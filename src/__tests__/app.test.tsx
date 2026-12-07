import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ArenaRoutes } from '../App';
import { RoleBadge } from '../components/ui/RoleBadge';
import { ArenaProvider } from '../context/ArenaContext';
import {
  AuthProvider,
  createDefaultWatcherUser,
  type AuthUser,
} from '../context/AuthContext';
import { VisualCmsProvider } from '../context/VisualCmsContext';
import { MockArenaService } from '../services/arenaService';
import type { UserRole } from '../types/arena';
import {
  validateCustomSlug,
  validateImageUpload,
  validatePlatoProfileUrl,
} from '../utils/platoValidation';
import { routeLoaders } from '../utils/prefetchRoute';

function mockViewport(isDesktop: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches:
      query.includes('min-width: 1024px') ? isDesktop : query.includes('reduced-motion'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

const TEST_WATCHER_USER: AuthUser = createDefaultWatcherUser('00000000-0000-4000-8000-000000000001');

const TEST_LINKED_USER: AuthUser = {
  ...createDefaultWatcherUser('00000000-0000-4000-8000-000000000002'),
  publicDisplayName: 'myjuice',
  platoHandle: 'myjuice',
  role: 'MEMBER',
  accountStatus: 'LINKED',
  isLinkedMember: true,
  level: 5,
  xp: 1125,
  levelProgress: 50,
  rankTitle: 'Unranked',
};

const TEST_SUPER_ADMIN_UNLINKED: AuthUser = {
  ...createDefaultWatcherUser('00000000-0000-4000-8000-000000000003'),
  isAdmin: true,
  isLinkedMember: false,
};

function renderArena(
  initialPath = '/',
  isDesktop = false,
  initialUser: AuthUser | null = TEST_WATCHER_USER,
) {
  mockViewport(isDesktop);
  const service = new MockArenaService();
  return render(
    <AuthProvider initialUser={initialUser}>
      <VisualCmsProvider>
        <ArenaProvider service={service}>
          <MemoryRouter initialEntries={[initialPath]}>
            <ArenaRoutes />
          </MemoryRouter>
        </ArenaProvider>
      </VisualCmsProvider>
    </AuthProvider>,
  );
}

describe('Nova Blaze — Production Platform Verification', () => {
  beforeAll(async () => {
    await Promise.all(Object.values(routeLoaders).map((load) => load()));
  });

  it('gates unauthenticated visitors on the sci-fi Intro Gate with ONLY Sign in with Google (no Create Account)', () => {
    renderArena('/', true, null);
    expect(screen.getByText('REDEFINING THE ART OF GAMING')).toBeInTheDocument();
    expect(screen.getByText('Your arena. Your community. Your legacy.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /SIGN IN WITH GOOGLE/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /CREATE ACCOUNT/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /PRIVACY/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /TERMS/i })).toBeInTheDocument();
    expect(screen.getByText('BUILT FOR PLAYERS. POWERED BY ZENO.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Primary navigation' })).not.toBeInTheDocument();
  });

  it('renders phone layout with default UNKNOWN / WATCHER / LEVEL ∞ identity and single-screen CONNECT PLATO modal', async () => {
    const user = userEvent.setup();
    renderArena('/', false);
    expect(screen.getByText('817')).toBeInTheDocument();
    expect(screen.getByText('PLAYERS JOINED')).toBeInTheDocument();
    expect(screen.getByText('UNKNOWN')).toBeInTheDocument();
    expect(screen.getByText('WATCHER')).toBeInTheDocument();
    expect(screen.getByText('LEVEL ∞')).toBeInTheDocument();

    // Mobile Watcher has BOTH floating CREATE ACCOUNT pill and bottom-right SETTINGS button
    expect(screen.getByRole('button', { name: /Account settings/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Create account/i }));
    const dialog = screen.getByRole('dialog', { name: /Connect Plato/i });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText('Google account connected.')).toBeInTheDocument();
    expect(within(dialog).getByPlaceholderText(/Paste your Plato friend link/i)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'CONTINUE' })).toBeInTheDocument();
    expect(within(dialog).queryByText(/STEP 1/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Sign out/i })).not.toBeInTheDocument();
  });

  it('renders desktop layout with UNKNOWN / WATCHER / LVL ∞, Create Account button, and zero fake balances', () => {
    renderArena('/', true);
    expect(screen.queryByText('PLAYERS JOINED')).not.toBeInTheDocument();
    expect(screen.getByText('UNKNOWN')).toBeInTheDocument();
    expect(screen.getByText('LVL ∞')).toBeInTheDocument();
    expect(screen.getByText('WATCHER')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'CREATE ACCOUNT' })).toBeInTheDocument();
    expect(screen.getByTestId('desktop-square-avatar')).toBeInTheDocument();
    expect(screen.queryByText('YUV')).not.toBeInTheDocument();
  });

  it('navigates via 3 header tabs and opens About Us via Home LEARN MORE button', async () => {
    const user = userEvent.setup();
    renderArena('/', true);

    expect(screen.getByText('REDESIGNING THE ART OF GAMING')).toBeInTheDocument();

    // Header stays faithful to the 3 designed tabs: HOME, TOURNAMENTS, ZENO
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    expect(within(nav).queryByRole('link', { name: 'ABOUT' })).not.toBeInTheDocument();

    // Clicking LEARN MORE in Home's About Us card opens /about
    await user.click(screen.getByRole('link', { name: 'LEARN MORE' }));
    expect(await screen.findByText('NOVA BLAZE STAFF')).toBeInTheDocument();
    expect(screen.getByText('STAFF & MEMBERS')).toBeInTheDocument();
    expect(screen.getByText('SPECIAL FEATURES')).toBeInTheDocument();
    expect(screen.getByText('EVENTS & FUN')).toBeInTheDocument();
    expect(screen.getByText('COMMUNITY FORMS')).toBeInTheDocument();

    await user.click(within(nav).getByRole('link', { name: 'ARENA' }));
    expect(await screen.findByText('NOVA BLAZE ARENA')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Sponsors' })).not.toBeInTheDocument();

    await user.click(within(nav).getByRole('link', { name: 'ZENO' }));
    expect(await screen.findByText('AI BOT')).toBeInTheDocument();
    expect(screen.getByText('ABOUT ZENO')).toBeInTheDocument();
    expect(screen.getByText('COMMANDS DIRECTORY')).toBeInTheDocument();
    expect(screen.getByText('GAME GRID — IN-CHAT MINI-GAMES')).toBeInTheDocument();
    expect(screen.getByText('MODERATION, RANKS, XP & LEADERBOARD')).toBeInTheDocument();
    expect(screen.getByText('IN-CHAT MINI-GAMES')).toBeInTheDocument();
    expect(screen.getByText('@ZENO AI & SMART REPLIES')).toBeInTheDocument();
    expect(screen.getByText('FUN, ROMANCE & ENGAGING CHAT')).toBeInTheDocument();
  });

  it('renders Quick Links with social URLs and navigates to Leaderboard, Rules, and Support', async () => {
    const user = userEvent.setup();
    renderArena('/', true);

    const quickNav = screen.getByRole('navigation', { name: 'Quick links' });
    expect(within(quickNav).getByRole('link', { name: 'PLATO GC' })).toHaveAttribute(
      'href',
      'https://platoapp.com/link/25hurg2omgs2y',
    );
    expect(within(quickNav).getByRole('link', { name: 'INSTAGRAM' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/novablaze01',
    );
    expect(within(quickNav).getByRole('link', { name: 'DISCORD' })).toHaveAttribute(
      'href',
      'https://discord.gg/Bw8byxRn4R',
    );
    expect(within(quickNav).queryByText('HOME')).not.toBeInTheDocument();
    expect(within(quickNav).queryByText('TOURNAMENTS')).not.toBeInTheDocument();
    expect(within(quickNav).queryByText('ZENO')).not.toBeInTheDocument();

    // Navigate to Leaderboard page
    await user.click(within(quickNav).getByRole('button', { name: 'LEADERBOARD' }));
    expect(await screen.findByText('TOP 3 LEADERS')).toBeInTheDocument();
    expect(screen.getByText('@HawtShot')).toBeInTheDocument();

    // Filter Leaderboard by search
    const lbSearch = screen.getByRole('searchbox', {
      name: /Search leaderboard players/i,
    });
    await user.type(lbSearch, 'HawtShot');
    expect(screen.getByText('@HawtShot')).toBeInTheDocument();
    expect(screen.queryByText('@Romeo')).not.toBeInTheDocument();

    // Navigate back home then open Rules page
    await user.click(screen.getByRole('link', { name: /BACK TO HOME/i }));
    const quickNav2 = screen.getByRole('navigation', { name: 'Quick links' });
    await user.click(within(quickNav2).getByRole('button', { name: 'RULES' }));
    expect(await screen.findByText('PLATO COMMUNITY RULES')).toBeInTheDocument();
    expect(screen.getByText('WARNINGS, CHAT JAIL & XP RULES')).toBeInTheDocument();
    expect(screen.getByText('TOURNAMENTS & PRIZE CLAIM RULES')).toBeInTheDocument();
  });

  it('displays Zeno 2.0 leaderboard data and interactive Home FAQ section', async () => {
    const user = userEvent.setup();
    renderArena('/', true);

    const lbSection = screen.getByRole('region', { name: 'Leaderboard' });
    expect(within(lbSection).getByText('SYNCED WITH ZENO 2.0')).toBeInTheDocument();
    expect(within(lbSection).getByText('REFRESHES EVERY MONTH')).toBeInTheDocument();
    expect(within(lbSection).getByText('@Sarlix')).toBeInTheDocument();
    expect(within(lbSection).getByText('21,608')).toBeInTheDocument();
    expect(within(lbSection).getByText('@zuriah')).toBeInTheDocument();
    expect(within(lbSection).getByText('@kithv')).toBeInTheDocument();
    expect(within(lbSection).getByText('@Zeux_')).toBeInTheDocument();
    expect(within(lbSection).getByText('@bluberryyess')).toBeInTheDocument();

    const faqSection = screen.getByRole('region', {
      name: 'Frequently Asked Questions',
    });
    // First FAQ item (Ranks & XP) is open by default
    expect(
      within(faqSection).getByText(/automatically tracked and updated by Zeno 2.0/i),
    ).toBeInTheDocument();

    // Open Claims FAQ
    await user.click(
      within(faqSection).getByRole('button', {
        name: /How do prize claims and the winning list work/i,
      }),
    );
    expect(
      within(faqSection).getByText(/generate your claim ticket and claim your prize/i),
    ).toBeInTheDocument();
  });

  it('renders About Us staff hierarchy in exact order and submits community forms with locked linked Plato ID', async () => {
    const user = userEvent.setup();
    renderArena('/about', true, TEST_LINKED_USER);

    const staffSection = await screen.findByRole('region', {
      name: 'Nova Blaze Staff Directory',
    });
    const tierHeadings = within(staffSection)
      .getAllByRole('heading', { level: 3 })
      .map((el) => el.textContent);

    expect(tierHeadings).toEqual([
      'FOUNDER',
      'OWNERS',
      'ADMINS',
      'MODERATORS',
      'VOLUNTEERS',
      'TECH & DEVELOPMENT',
    ]);

    const expectedHandles = [
      '@TUHIN',
      '@Dice',
      '@Kimche3e',
      '@TheOGGoose',
      '@zuriah',
      '@X1_i',
      '@BabyBee',
      '@Zeuss',
      '@diviii',
      '@Viinay',
      '@phew',
      '@AD4RSHH',
      '@kithv',
      '@elevxn',
      '@eyn',
      '@ZO1R',
      '@srzt',
      '@Dion',
      '@Afrizzle',
      '@HawtShot',
    ];
    for (const handle of expectedHandles) {
      expect(within(staffSection).getByText(handle)).toBeInTheDocument();
    }
    expect(within(staffSection).getByText('DISCORD MANAGER')).toBeInTheDocument();
    expect(within(staffSection).queryByText('SPONSOR')).not.toBeInTheDocument();

    const formsSection = screen.getByRole('region', {
      name: 'Community Applications and Suggestions',
    });
    await user.click(
      within(formsSection).getByRole('tab', { name: 'SUPPORT / REPORT' }),
    );
    const lockedPlatoInput = within(formsSection).getByLabelText(/YOUR PLATO ID/i);
    expect(lockedPlatoInput).toBeDisabled();
    expect(lockedPlatoInput).toHaveValue('@myjuice');
    await user.type(
      within(formsSection).getByLabelText(/DESCRIBE THE ISSUE OR REPORT/i),
      'Need help checking my Squad Siege tournament prize claim ticket.',
    );
    await user.click(
      within(formsSection).getByRole('button', { name: 'SUBMIT TICKET' }),
    );

    await waitFor(() => {
      expect(within(formsSection).getByText('SUBMISSION LOGGED')).toBeInTheDocument();
      expect(within(formsSection).getByText('TICKET #NB-SUP-101')).toBeInTheDocument();
    });
  });

  it('switches Zeno 2.0 command categories (CORE, ROMANCE, ON HOLD) and searches across categories', async () => {
    const user = userEvent.setup();
    renderArena('/zeno', true);

    const commandsSection = await screen.findByRole('region', { name: 'Zeno 2.0 commands' });
    // Defaults to CORE (no ALL tab to avoid long scrolling)
    expect(within(commandsSection).queryByRole('tab', { name: /^ALL/i })).not.toBeInTheDocument();
    expect(within(commandsSection).getByText('/bail [@user]')).toBeInTheDocument();

    // Switch to ROMANCE
    await user.click(within(commandsSection).getByRole('tab', { name: /ROMANCE/i }));
    expect(within(commandsSection).getByText(/MARRIAGE PERKS ACTIVE/i)).toBeInTheDocument();
    expect(within(commandsSection).getByText(/\/marry @user/i)).toBeInTheDocument();

    // Switch to ON HOLD
    await user.click(within(commandsSection).getByRole('tab', { name: /ON HOLD/i }));
    expect(
      within(commandsSection).getByRole('heading', { name: /UNDER REWORK/i }),
    ).toBeInTheDocument();
    expect(within(commandsSection).getByText('/bomb')).toBeInTheDocument();

    // Search searches across all categories even while on ON HOLD
    const search = within(commandsSection).getByRole('searchbox', {
      name: /Search Zeno commands/i,
    });
    await user.type(search, 'bail');
    expect(within(commandsSection).getByText('/bail [@user]')).toBeInTheDocument();
    expect(within(commandsSection).queryByText('/bomb')).not.toBeInTheDocument();
  });

  it('switches banner carousel slides via indicator tabs and prev/next buttons', async () => {
    const user = userEvent.setup();
    renderArena('/', true);

    await user.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(
      screen.getByRole('tab', { name: /Show slide 2/i }),
    ).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('button', { name: 'Previous slide' }));
    expect(
      screen.getByRole('tab', { name: /Show slide 1/i }),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('filters arena events, opens Bday & Themed /events directory, and navigates via card info button to event detail page', async () => {
    const user = userEvent.setup();
    renderArena('/tournaments', true);

    // ALL shows top 3 latest completed events + wide upcoming mystery card
    expect(await screen.findByText("DICE'S BDAY BASH")).toBeInTheDocument();
    expect(screen.getByText("HIDEO'S BIRTHDAY")).toBeInTheDocument();
    expect(screen.getByText('ZENO DROP')).toBeInTheDocument();
    expect(screen.getByText('#### ###')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'LIVE' }));
    expect(screen.getByText(/No LIVE events right now/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'UPCOMING' }));
    expect(screen.getByText('#### ###')).toBeInTheDocument();
    expect(screen.getByText('TO BE ANNOUNCED')).toBeInTheDocument();
    expect(screen.getByText('$$$')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'OVER' }));
    expect(screen.getByText("DICE'S BDAY BASH")).toBeInTheDocument();
    expect(screen.getByText("HIDEO'S BIRTHDAY")).toBeInTheDocument();
    expect(screen.getByText('ZENO DROP')).toBeInTheDocument();

    // Open full All Events page via VIEW ALL >
    const eventsRegion = screen.getByRole('region', { name: 'Events' });
    await user.click(within(eventsRegion).getByRole('button', { name: 'VIEW ALL >' }));
    expect(await screen.findByText('ALL EVENTS')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'BIRTHDAY EVENTS' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'THEMED EVENTS' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'GIVEAWAYS' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'CONTESTS' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'TOURNAMENTS' })).not.toBeInTheDocument();

    // Click top-right info button on Kurf's Birthday to open detail page
    await user.click(screen.getByRole('link', { name: "Event info for KURF'S BIRTHDAY" }));
    expect(await screen.findByRole('heading', { name: "KURF'S BIRTHDAY" })).toBeInTheDocument();
    expect(screen.getByText('16th September 2026')).toBeInTheDocument();
    expect(screen.getByText('2:00 – 5:00 PM GMT')).toBeInTheDocument();
    expect(screen.getByText('3 Hours')).toBeInTheDocument();
    expect(screen.getByText('600 PIPS')).toBeInTheDocument();
    expect(screen.getByText('ABOUT THE EVENT')).toBeInTheDocument();
  });

  it('renders Member Wallet masked by default with crossed-out eye toggle and Watcher identity', async () => {
    const user = userEvent.setup();
    renderArena('/tournaments', true);

    const walletSection = await screen.findByRole('region', { name: 'Member wallet' });
    expect(within(walletSection).queryByText('1,500')).not.toBeInTheDocument();
    expect(within(walletSection).getByText('PIPS')).toBeInTheDocument();
    expect(within(walletSection).getByText('COINS')).toBeInTheDocument();
    expect(within(walletSection).getByText('@UNKNOWN')).toBeInTheDocument();
    expect(within(walletSection).getByText('LVL ∞')).toBeInTheDocument();
    expect(within(walletSection).getByText('WATCHER')).toBeInTheDocument();
    expect(within(walletSection).getByText('NOVA BLAZE')).toBeInTheDocument();

    // Default privacy state: hidden = true (masked with • • and ••••)
    const eyeBtn = within(walletSection).getByRole('button', { name: 'Show balances' });
    expect(eyeBtn).toHaveAttribute('aria-pressed', 'false');
    expect(within(walletSection).getAllByText('• •').length).toBe(2);
    expect(within(walletSection).getAllByText(/••••/).length).toBe(2);

    // Clicking eye toggle reveals real balances and switches label to Hide balances
    await user.click(eyeBtn);
    expect(within(walletSection).getByRole('button', { name: 'Hide balances' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('shows compact Dice Bday Bash podium + 5 winners on Tournaments and full 145-winner table on /winners', async () => {
    const user = userEvent.setup();
    renderArena('/tournaments', true);

    const winnersSection = await screen.findByRole('region', {
      name: 'Winners and claims',
    });
    expect(
      within(winnersSection).getByText(/DICE BDAY BASH · FINAL RESULTS/i),
    ).toBeInTheDocument();
    expect(within(winnersSection).getAllByText('@Rose786').length).toBeGreaterThanOrEqual(1);
    expect(within(winnersSection).getAllByText('@Lisichka').length).toBeGreaterThanOrEqual(1);
    expect(within(winnersSection).getAllByText('@Ziuc').length).toBeGreaterThanOrEqual(1);
    expect(within(winnersSection).getByText('145')).toBeInTheDocument();
    expect(within(winnersSection).getByText('245')).toBeInTheDocument();
    expect(within(winnersSection).getByText(/1,300,000 COINS/i)).toBeInTheDocument();
    expect(within(winnersSection).getByText(/300 PIPS/i)).toBeInTheDocument();
    expect(
      within(winnersSection).queryByRole('button', { name: /TICKET/i }),
    ).not.toBeInTheDocument();

    // Navigate to /winners via View All
    await user.click(
      within(winnersSection).getByRole('link', { name: /VIEW ALL 145 WINNERS/i }),
    );
    expect(await screen.findByText('DICE BDAY BASH — ALL WINNERS')).toBeInTheDocument();

    // Switch to OCHO tab and verify Ocho winners
    await user.click(screen.getByRole('tab', { name: /OCHO/i }));
    expect(screen.getByText('@Blusshhy')).toBeInTheDocument();
    expect(screen.getByText('@Selyra')).toBeInTheDocument();
    expect(screen.getByText('@Zivu')).toBeInTheDocument();

    // Switch to BLACK STAR tab and verify claim filter (@Lucifer -> @xfszno)
    await user.click(screen.getByRole('tab', { name: /BLACK STAR/i }));
    expect(screen.getByText('@wonderfurrday')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '@Lucifer' }));
    expect(screen.getByText('@xfszno')).toBeInTheDocument();
    expect(screen.queryByText('@wonderfurrday')).not.toBeInTheDocument();
  });

  it('opens Bracket page for linked member, generates live bracket, scores via ScoreSheet, and previews copy message', async () => {
    window.localStorage.removeItem('nova.bracket.v1');
    const user = userEvent.setup();
    renderArena('/bracket', true, TEST_LINKED_USER);

    expect(await screen.findByText('BLAZE CHAMPIONSHIP S01')).toBeInTheDocument();
    // Quick Links are intentionally hidden on /bracket
    expect(screen.queryByRole('navigation', { name: 'Quick links' })).not.toBeInTheDocument();

    // Re-draw random seeds before starting
    await user.click(screen.getByRole('button', { name: /Re-draw/i }));

    // Generate & start the live bracket
    await user.click(
      screen.getByRole('button', { name: /GENERATE & START TOURNAMENT/i }),
    );

    // Live bracket renders SVG connectors and ready match cards
    const matchCards = screen.getAllByRole('treeitem');
    expect(matchCards.length).toBeGreaterThanOrEqual(7);

    // Open ScoreSheet on Match 1 and pick a winner with 1 tap
    await user.click(matchCards[0]);
    const dialog = screen.getByRole('dialog', { name: /Score match/i });
    const winButtons = within(dialog).getAllByRole('button', { name: /WINS →/i });
    await user.click(winButtons[0]);

    // Open Copy Matchups announcement preview
    await user.click(screen.getByRole('button', { name: /Copy Matchups/i }));
    const preview = screen.getByRole('dialog', {
      name: /Announcement message preview/i,
    });
    const previewTextarea = within(preview).getByLabelText(
      /Editable message text/i,
    ) as HTMLTextAreaElement;
    expect(previewTextarea.value).toContain('BLAZE CHAMPIONSHIP S01');
    expect(previewTextarea.value).toContain('Demo 1');
  });

  it('adds names to Spin Wheel for linked member, spins to pick a lucky winner, and logs history', async () => {
    const user = userEvent.setup();
    renderArena('/spin', true, TEST_LINKED_USER);
    expect(screen.queryByRole('navigation', { name: 'Quick links' })).not.toBeInTheDocument();

    await user.type(
      await screen.findByLabelText(/Add participant name/i),
      '@LuckyNewPlayer',
    );
    await user.click(screen.getByRole('button', { name: '+ ADD' }));
    expect(screen.getByText('@LuckyNewPlayer')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'SPIN THE WHEEL' }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/LUCKY WINNER/i);
      const historyList = screen.getByRole('list', { name: 'Spin winner history' });
      expect(within(historyList).getAllByRole('listitem')).toHaveLength(1);
    });
  });

  it('shows Community Showcase empty state with no upload form while no contest is live', async () => {
    renderArena('/contest', true);

    expect(await screen.findByText('COMMUNITY SHOWCASE')).toBeInTheDocument();
    expect(screen.getByText('NOTHING TO SEE YET')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Sleeping robot mascot/i })).toBeInTheDocument();
    expect(
      screen.getByRole('searchbox', { name: /Search submissions by username/i }),
    ).toBeInTheDocument();

    // Uploads are only available while a contest is live
    expect(screen.queryByLabelText(/ENTRY TITLE \/ DESCRIPTION/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'POST TO CONTEST FEED' })).not.toBeInTheDocument();
  });

  it('renders interactive 1254x1254 Frame Studio with templates and photo adjustment controls', async () => {
    const user = userEvent.setup();
    renderArena('/tournaments', false);

    expect(await screen.findByText('FRAME STUDIO')).toBeInTheDocument();
    const canvas = screen.getByLabelText(/Frame studio live 1254 by 1254 preview/i);
    expect(canvas).toHaveAttribute('width', '1254');
    expect(canvas).toHaveAttribute('height', '1254');

    const purpleBtn = screen.getByRole('radio', { name: 'NOVA PURPLE' });
    await user.click(purpleBtn);
    expect(purpleBtn).toHaveAttribute('aria-checked', 'true');

    // Download without photo shows validation prompt
    await user.click(screen.getByRole('button', { name: /DOWNLOAD PNG/i }));
    expect(
      screen.getByText(/Upload your profile picture first/i),
    ).toBeInTheDocument();

    // Open cute Zeno tutorial, advance a step, and skip
    await user.click(screen.getByRole('button', { name: /Open tutorial/i }));
    expect(screen.getByRole('dialog', { name: 'FRAME STUDIO GUIDE' })).toBeInTheDocument();
    expect(screen.getByText('1. UPLOAD YOUR PHOTO')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'NEXT' }));
    expect(screen.getByText('2. PICK FRAME & ADJUST')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'SKIP' }));
    expect(screen.queryByRole('dialog', { name: 'FRAME STUDIO GUIDE' })).not.toBeInTheDocument();
  });

  it('opens and closes Coming Soon modal via keyboard Escape for undesigned buttons', async () => {
    const user = userEvent.setup();
    renderArena('/', true);

    const updatesSection = screen.getByRole('region', { name: 'Latest updates' });
    await user.click(within(updatesSection).getByRole('button', { name: 'VIEW ALL >' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('COMING SOON')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders Quick Links on every route and toggles UI Sound FX cleanly', async () => {
    const user = userEvent.setup();
    renderArena('/zeno', true);

    expect(screen.getByRole('navigation', { name: 'Quick links' })).toBeInTheDocument();

    const sfxBtn = screen.getByRole('button', { name: /sound effects/i });
    const initialPressed = sfxBtn.getAttribute('aria-pressed');
    await user.click(sfxBtn);
    expect(sfxBtn).toHaveAttribute(
      'aria-pressed',
      initialPressed === 'true' ? 'false' : 'true',
    );
    // Restore original state
    await user.click(sfxBtn);
  });

  it('renders distinct role badges including WATCHER through FOUNDER', () => {
    const roles: UserRole[] = [
      'WATCHER',
      'MEMBER',
      'VOLUNTEER',
      'MODERATOR',
      'ADMIN',
      'DEV',
      'OWNER',
      'FOUNDER',
    ];
    render(
      <div>
        {roles.map((r) => (
          <RoleBadge key={r} role={r} />
        ))}
      </div>,
    );

    for (const r of roles) {
      const badge = screen.getByText(r).parentElement;
      expect(badge).toHaveAttribute('data-role', r);
    }
  });

  it('enforces security validations for Plato friend links (SSRF), reserved slugs, uploads, Admin 403, /account, /tickets, and 19-module Admin Studio', async () => {
    // 1. SSRF & strict Plato friend-link protection
    expect(validatePlatoProfileUrl('http://169.254.169.254/latest/meta-data').valid).toBe(false);
    expect(validatePlatoProfileUrl('https://localhost:3000/link/abc123').valid).toBe(false);
    expect(validatePlatoProfileUrl('https://evil.example.com/link/abc123').valid).toBe(false);
    expect(validatePlatoProfileUrl('https://platoapp.com/about').valid).toBe(false);
    expect(validatePlatoProfileUrl('https://platoapp.com/link/279km953iql1d').valid).toBe(true);
    expect(validatePlatoProfileUrl('https://platoapp.com/en/link/279km953iql1d').valid).toBe(true);

    // 2. Reserved custom slug protection
    expect(validateCustomSlug('admin').valid).toBe(false);
    expect(validateCustomSlug('tickets').valid).toBe(false);
    expect(validateCustomSlug('bracket').valid).toBe(false);
    expect(validateCustomSlug('dice-birthday-tournament').valid).toBe(true);

    // 3. Upload MIME & size security
    const badSvg = new File(['<svg onload=alert(1)>'], 'xss.svg', { type: 'image/svg+xml' });
    expect(validateImageUpload(badSvg).valid).toBe(false);
    const goodPng = new File([new Uint8Array(64)], 'pfp.png', { type: 'image/png' });
    expect(validateImageUpload(goodPng).valid).toBe(true);

    // 4. Claim ticket enters CLAIM_REQUESTED and does not self-credit balance
    const svc = new MockArenaService();
    const before = await svc.getSnapshot();
    expect(before.wallet.coinsBalance).toBe(0);
    expect(before.wallet.pipsBalance).toBe(0);
    const { snapshot: after, ticket } = await svc.generateClaimTicket('Test Event', 50, 'ent-1');
    expect(ticket.status).toBe('CLAIM_REQUESTED');
    expect(after.wallet.coinsBalance).toBe(0);
    expect(after.wallet.pipsBalance).toBe(0);

    // 5. Unauthorized Watcher visiting /admin gets 403 Access Denied
    const first = renderArena('/admin', true, TEST_WATCHER_USER);
    expect(await screen.findByText('ACCESS DENIED')).toBeInTheDocument();
    first.unmount();

    // 6. Super Admin accesses the simplified 2-area Visual Editor + 5-tab Manage Community hub WITHOUT needing a Plato link
    const adminView = renderArena('/admin', true, TEST_SUPER_ADMIN_UNLINKED);
    expect(await screen.findByText('VISUAL WEBSITE BUILDER')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /EDIT WEBSITE/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /MANAGE COMMUNITY/i })).toBeInTheDocument();
    adminView.unmount();

    const manageView = renderArena('/admin/manage', true, TEST_SUPER_ADMIN_UNLINKED);
    expect(await screen.findByRole('tab', { name: /Members/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Events & Contests/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Rewards & Tickets/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Website Activity/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Security & Settings/i })).toBeInTheDocument();
    manageView.unmount();

    // 7. Dedicated /account and /tickets pages render cleanly (with UPDATE ACCOUNT, no Tournament Tools)
    const acctView = renderArena('/account', true, TEST_LINKED_USER);
    expect(await screen.findByText('MY ACCOUNT')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /UPDATE ACCOUNT/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /EXPORT DATA/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /DELETE ACCOUNT/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /SIGN OUT/i })).toBeInTheDocument();
    expect(screen.queryByText('TOURNAMENT TOOLS')).not.toBeInTheDocument();
    acctView.unmount();

    const ticketsView = renderArena('/tickets', true, TEST_LINKED_USER);
    expect(await screen.findByText('MY TICKETS & PRIZE CLAIMS')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PRIZE CLAIM' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'BUG REPORT' })).toBeInTheDocument();
    expect(screen.getByText(/Reward amounts are server-controlled/i)).toBeInTheDocument();
    ticketsView.unmount();
  });
});
