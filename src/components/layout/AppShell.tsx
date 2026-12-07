import { Suspense, lazy, useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useVisualCms } from '../../context/VisualCmsContext';
import editorStyles from '../../features/cms/VisualEditor.module.css';

const EditorChrome = lazy(() =>
  import('../../features/cms/EditorChrome').then((m) => ({ default: m.EditorChrome })),
);
import { useIsDesktop, ViewportOverrideProvider } from '../../hooks/useIsDesktop';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import { soundEngine } from '../../utils/soundEngine';
import { QuickLinksSection } from '../home/QuickLinksSection';
import { AccountRegistrationModal } from '../account/AccountRegistrationModal';
import { ComingSoonModal } from '../ui/ComingSoonModal';
import { NavigationProgressBar } from '../ui/RouteLoader';
import { ScrollProgressBar } from '../ui/ScrollProgressBar';
import { TacticalCursor } from '../ui/TacticalCursor';
import { ArenaFooter } from './ArenaFooter';
import { DesktopFrame } from './DesktopFrame';
import { DesktopHeader } from './DesktopHeader';
import { PhoneBottomHud } from './PhoneBottomHud';
import { PhoneHeader } from './PhoneHeader';
import styles from './AppShell.module.css';

interface AppShellProps {
  children: ReactNode;
}

const INTERACTIVE_SFX_SELECTOR =
  'a, button:not(:disabled), [role="tab"], [role="radio"]';

function GlobalAnnouncementStrip() {
  const { site } = useVisualCms();
  const bar = site.branding.announcementBar;
  if (!bar?.enabled || !bar.text.trim()) return null;

  const isExternal = /^https?:\/\//i.test(bar.linkUrl || '');
  return (
    <div className={editorStyles.announcementStrip} role="region" aria-label="Announcement">
      <span>{bar.text}</span>
      {bar.linkLabel && bar.linkUrl && (
        isExternal ? (
          <a href={bar.linkUrl} target="_blank" rel="noopener noreferrer" className={editorStyles.announcementLink}>
            {bar.linkLabel}
          </a>
        ) : (
          <Link to={bar.linkUrl} className={editorStyles.announcementLink}>
            {bar.linkLabel}
          </Link>
        )
      )}
    </div>
  );
}

function AppShellInner({ children }: AppShellProps) {
  const isDesktop = useIsDesktop();
  const location = useLocation();
  const { isEditMode, isPreviewMode } = useVisualCms();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastPathRef = useRef<string>(location.pathname);

  const activeEditorChrome = isEditMode && !isPreviewMode;
  const isManageRoute = location.pathname.startsWith('/admin/manage') || location.pathname === '/admin';

  useScrollReveal(scrollRef, location.pathname);

  useEffect(() => {
    if (scrollRef.current && !location.hash) {
      scrollRef.current.scrollTop = 0;
    }
    if (lastPathRef.current !== location.pathname) {
      lastPathRef.current = location.pathname;
      soundEngine.playTab();
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    let lastHoveredEl: Element | null = null;

    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const target = (e.target as Element | null)?.closest(
        INTERACTIVE_SFX_SELECTOR,
      );
      if (!target) {
        lastHoveredEl = null;
        return;
      }
      if (target !== lastHoveredEl) {
        lastHoveredEl = target;
        soundEngine.playHover();
      }
    };

    const onClick = (e: MouseEvent) => {
      const target = (e.target as Element | null)?.closest(
        INTERACTIVE_SFX_SELECTOR,
      );
      if (!target) return;
      if (target.getAttribute('data-no-global-click-sfx') === 'true') return;
      soundEngine.playClick();
    };

    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('click', onClick, { passive: true });
    return () => {
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('click', onClick);
    };
  }, []);

  const hideQuickLinks =
    location.pathname === '/bracket' ||
    location.pathname === '/spin' ||
    location.pathname.startsWith('/admin/edit/intro') ||
    isManageRoute;

  // Dedicated independent shell for /admin and /admin/manage (no nested phone HUD constraints or overflow!)
  if (isManageRoute) {
    return (
      <div
        style={{
          width: '100%',
          height: '100dvh',
          overflowY: 'auto',
          overflowX: 'hidden',
          background: 'var(--bg)',
          color: 'var(--text)',
          WebkitOverflowScrolling: 'touch',
        }}
        id="arena-scroll"
      >
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '16px 14px 48px', width: '100%' }}>
          {children}
        </div>
        <AccountRegistrationModal />
        <ComingSoonModal />
      </div>
    );
  }

  if (isDesktop) {
    return (
      <div
        className={styles.desktopShell}
        data-layout="desktop"
        style={activeEditorChrome ? { paddingTop: 56 } : undefined}
      >
        <DesktopHeader />
        <NavigationProgressBar />
        <div
          ref={scrollRef}
          className={styles.desktopScroll}
          id="arena-scroll"
          tabIndex={0}
          aria-label="Page content"
          style={activeEditorChrome ? { top: 'calc(158 * var(--d) + 56px)' } : undefined}
        >
          <GlobalAnnouncementStrip />
          <main className={styles.desktopMain}>
            <div key={location.pathname} className="page-stage-enter">
              {children}
              {!hideQuickLinks && (
                <>
                  <QuickLinksSection isDesktop />
                  <ArenaFooter isDesktop />
                </>
              )}
            </div>
          </main>
        </div>
        <DesktopFrame />
        <TacticalCursor />
        <AccountRegistrationModal />
        <ComingSoonModal />
      </div>
    );
  }

  return (
    <div className={styles.phoneViewport} data-layout="phone">
      <div
        className={styles.phoneShell}
        style={activeEditorChrome ? { paddingTop: 56 } : undefined}
      >
        <PhoneHeader />
        <ScrollProgressBar
          scrollRef={scrollRef}
          isDesktop={false}
          routeKey={location.pathname}
        />
        <NavigationProgressBar />
        <div
          ref={scrollRef}
          className={styles.phoneScroll}
          id="arena-scroll"
        >
          <GlobalAnnouncementStrip />
          <div className={styles.phoneRail}>
            <main
              className={styles.phoneMain}
              style={activeEditorChrome ? { paddingBottom: 92 } : undefined}
            >
              <div key={location.pathname} className="page-stage-enter">
                {children}
                {!hideQuickLinks && (
                  <>
                    <QuickLinksSection isDesktop={false} />
                    <ArenaFooter isDesktop={false} />
                  </>
                )}
              </div>
            </main>
          </div>
        </div>
        {/* Replace competing bottom HUD while actively editing on mobile; restore in Preview & normal browsing */}
        {!activeEditorChrome && <PhoneBottomHud />}
        <AccountRegistrationModal />
        <ComingSoonModal />
      </div>
    </div>
  );
}

export function AppShell({ children }: AppShellProps) {
  const { isAdmin, isEditMode, isPreviewMode, previewDevice } = useVisualCms();
  const nativeDesktop = useIsDesktop();
  const mountEditorChrome = isAdmin && (isEditMode || isPreviewMode);

  // Desktop Preview Mode with Phone or Tablet viewport simulation using REAL mobile components!
  if (isAdmin && isPreviewMode && nativeDesktop && (previewDevice === 'mobile' || previewDevice === 'tablet')) {
    return (
      <>
        <div className={editorStyles.previewDeviceStage}>
          <div
            className={
              previewDevice === 'mobile'
                ? editorStyles.previewDevicePhone
                : editorStyles.previewDeviceTablet
            }
          >
            <ViewportOverrideProvider mode={previewDevice === 'mobile' ? 'mobile' : 'desktop'}>
              <AppShellInner>{children}</AppShellInner>
            </ViewportOverrideProvider>
          </div>
        </div>
        {mountEditorChrome && (
          <Suspense fallback={null}>
            <EditorChrome />
          </Suspense>
        )}
      </>
    );
  }

  return (
    <>
      <AppShellInner>{children}</AppShellInner>
      {mountEditorChrome && (
        <Suspense fallback={null}>
          <EditorChrome />
        </Suspense>
      )}
    </>
  );
}
