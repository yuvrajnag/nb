import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ArenaRoutes } from '../App';

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: () => null,
  isSupabaseConfigured: () => false,
}));
import { ArenaProvider } from '../context/ArenaContext';
import { AuthProvider, createDefaultWatcherUser, type AuthUser } from '../context/AuthContext';
import { VisualCmsProvider } from '../context/VisualCmsContext';
import {
  BUILTIN_THEME_PRESETS,
  computeChangeSummary,
  computeThemeCssVars,
  createOriginalSiteBaseline,
  hydrateVisualSiteState,
  replaceMediaUrlEverywhere,
  sanitizeHexColor,
  sanitizePlainOrRichText,
  sanitizeSafeUrl,
} from '../features/cms/siteModel';
import { MockArenaService } from '../services/arenaService';

const WATCHER: AuthUser = createDefaultWatcherUser('00000000-0000-4000-8000-000000000011');
const SUPER_ADMIN: AuthUser = {
  ...createDefaultWatcherUser('00000000-0000-4000-8000-000000000012'),
  publicDisplayName: 'FounderAdmin',
  isAdmin: true,
};

function mockViewport(isDesktop: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('min-width: 1024px') ? isDesktop : query.includes('reduced-motion'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function renderWithCms(path: string, isDesktop: boolean, user: AuthUser | null) {
  mockViewport(isDesktop);
  const service = new MockArenaService();
  return render(
    <AuthProvider initialUser={user}>
      <VisualCmsProvider>
        <ArenaProvider service={service}>
          <MemoryRouter initialEntries={[path]}>
            <ArenaRoutes />
          </MemoryRouter>
        </ArenaProvider>
      </VisualCmsProvider>
    </AuthProvider>,
  );
}

describe('NOVA BLAZE — Visual Website Builder & Authoritative CMS', () => {
  beforeEach(() => {
    window.localStorage.clear();
    // Skip first-time onboarding modal in automated visual editing flows
    window.localStorage.setItem('nb_visual_cms_guide_seen_v1', '1');
  });

  it('migrates all real existing website content into Original NOVA BLAZE baseline and never resurrects emptied collections', () => {
    const baseline = createOriginalSiteBaseline();
    expect(baseline.home.banners.length).toBe(3);
    expect(baseline.events.length).toBeGreaterThanOrEqual(5);
    expect(baseline.frames.length).toBe(4);
    expect(baseline.about.staffGroups.length).toBeGreaterThan(0);
    expect(baseline.rules.sections.length).toBeGreaterThan(0);
    expect(baseline.home.faqs.length).toBeGreaterThan(0);

    // Explicitly emptied banners, events, and frames must remain empty after hydration (no seed resurrection!)
    const edited = structuredClone(baseline);
    edited.home.banners = [];
    edited.events = [];
    edited.frames = [];
    const hydrated = hydrateVisualSiteState(edited);
    expect(hydrated.home.banners).toEqual([]);
    expect(hydrated.events).toEqual([]);
    expect(hydrated.frames).toEqual([]);
  });

  it('validates colors, URLs, rich text sanitization, theme tokens, change summaries, and replace-everywhere media', () => {
    expect(sanitizeSafeUrl('javascript:alert(1)').valid).toBe(false);
    expect(sanitizeSafeUrl('//evil.example/x').valid).toBe(false);
    expect(sanitizeSafeUrl('/events').valid).toBe(true);
    expect(sanitizeSafeUrl('https://discord.gg/novablaze').valid).toBe(true);

    expect(sanitizeHexColor('#ff00aa', '#3474F7')).toBe('#FF00AA');
    expect(sanitizeHexColor('expression(alert(1))', '#3474F7')).toBe('#3474F7');

    expect(sanitizePlainOrRichText('Hello <script>alert(1)</script><b>World</b>')).toBe('Hello World');

    const crimson = BUILTIN_THEME_PRESETS.find((p) => p.id === 'crimson-blaze')!;
    const vars = computeThemeCssVars(crimson.tokens);
    expect(vars['--accent']).toBe('#EF4444');
    expect(vars['--bg']).toBe('#110306');

    const base = createOriginalSiteBaseline();
    const draft = structuredClone(base);
    draft.branding.siteName = 'NOVA ARENA X';
    draft.events[0].title = 'RENAMED SUMMER CUP';
    const diff = computeChangeSummary(base, draft);
    expect(diff.some((d) => d.area === 'branding')).toBe(true);
    expect(diff.some((d) => d.area === 'events')).toBe(true);

    const replaced = replaceMediaUrlEverywhere(
      base,
      '/banners/banner-novablaze.webp',
      'https://cdn.example/new-banner.webp',
    );
    expect(replaced.home.banners[0].desktopSrc).toBe('https://cdn.example/new-banner.webp');
  });

  it('hides all visual editing controls from ordinary users and returns 403 on /admin/edit/*', async () => {
    const pub = renderWithCms('/', true, WATCHER);
    expect(screen.queryByRole('button', { name: /EDIT WEBSITE/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('toolbar', { name: /Visual website editor toolbar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Edit Banner/i })).not.toBeInTheDocument();
    pub.unmount();

    const blocked = renderWithCms('/admin/edit/home', false, WATCHER);
    expect(await screen.findByText('ACCESS DENIED')).toBeInTheDocument();
    blocked.unmount();
  });

  it('lets a Super Admin edit existing Home copy live on mobile, Undo/Redo, Preview without pencils, and Publish', async () => {
    const user = userEvent.setup();
    renderWithCms('/admin/edit/home', false, SUPER_ADMIN);

    // Visual editor toolbar + real Home page load directly on mobile
    expect(await screen.findByRole('toolbar', { name: /Visual website editor toolbar/i })).toBeInTheDocument();
    const originalHeadline = createOriginalSiteBaseline().home.aboutHeadline;
    expect(screen.getByText(originalHeadline)).toBeInTheDocument();

    // Tap pencil on About NOVA BLAZE section
    await user.click(screen.getByRole('button', { name: 'Edit About NOVA BLAZE' }));
    const headingInput = await screen.findByDisplayValue(originalHeadline);
    await user.clear(headingInput);
    await user.type(headingInput, 'WELCOME TO THE NEW NOVA');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    // Draft updates live immediately on the real Home page
    await waitFor(() => {
      expect(screen.getByText('WELCOME TO THE NEW NOVA')).toBeInTheDocument();
    });

    // Undo restores original existing text; Redo reapplies new text
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => {
      expect(screen.getByText(originalHeadline)).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Redo' }));
    await waitFor(() => {
      expect(screen.getByText('WELCOME TO THE NEW NOVA')).toBeInTheDocument();
    });

    // Preview mode removes all editing pencils while displaying draft content
    await user.click(screen.getByRole('button', { name: 'Preview' }));
    expect(screen.queryByRole('button', { name: 'Edit About NOVA BLAZE' })).not.toBeInTheDocument();
    expect(screen.getByText('WELCOME TO THE NEW NOVA')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back to Edit' }));

    // Publish shows summary and goes live
    await user.click(screen.getByRole('button', { name: /Publish/i }));
    expect(await screen.findByText(/SUMMARY OF PENDING CHANGES/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Publish All Live/i }));
    await waitFor(() => {
      expect(screen.getByText('Your changes are live.')).toBeInTheDocument();
    });
  });

  it('lets a Super Admin edit an existing Event card directly on /admin/edit/events', async () => {
    const user = userEvent.setup();
    renderWithCms('/admin/edit/events', true, SUPER_ADMIN);

    expect(await screen.findByText("DICE'S BDAY BASH")).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: "Edit DICE'S BDAY BASH" }));

    const titleInput = await screen.findByLabelText(/Event Name/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'DICE GRAND CHAMPIONSHIP');
    await user.click(screen.getByRole('button', { name: 'Apply Changes' }));

    await waitFor(() => {
      expect(screen.getByText('DICE GRAND CHAMPIONSHIP')).toBeInTheDocument();
    });
  });

  it('lets a Super Admin preview & edit the Intro Gate at /admin/edit/intro without signing out', async () => {
    const user = userEvent.setup();
    renderWithCms('/admin/edit/intro', false, SUPER_ADMIN);

    expect(await screen.findByText('REDEFINING THE ART OF GAMING')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit Intro Sign-In Page' }));

    const taglineInput = await screen.findByDisplayValue('REDEFINING THE ART OF GAMING');
    await user.clear(taglineInput);
    await user.type(taglineInput, 'SEASON 5 IS LIVE');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    await waitFor(() => {
      expect(screen.getByText('SEASON 5 IS LIVE')).toBeInTheDocument();
    });
  });
});
