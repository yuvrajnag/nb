import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useIsDesktop } from '../../hooks/useIsDesktop';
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

export function AppShell({ children }: AppShellProps) {
  const isDesktop = useIsDesktop();
  const location = useLocation();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastPathRef = useRef<string>(location.pathname);

  useScrollReveal(scrollRef, location.pathname);

  // Reset scroll + play subtle route transition snap on navigation
  useEffect(() => {
    if (scrollRef.current && !location.hash) {
      scrollRef.current.scrollTop = 0;
    }
    if (lastPathRef.current !== location.pathname) {
      lastPathRef.current = location.pathname;
      soundEngine.playTab();
    }
  }, [location.pathname, location.hash]);

  // Global minimal delegated tactical SFX on interactive controls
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
    location.pathname === '/bracket' || location.pathname === '/spin';

  if (isDesktop) {
    return (
      <div className={styles.desktopShell} data-layout="desktop">
        <DesktopHeader />
        <NavigationProgressBar />
        <div
          ref={scrollRef}
          className={styles.desktopScroll}
          id="arena-scroll"
          tabIndex={0}
          aria-label="Page content"
        >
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
      <div className={styles.phoneShell}>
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
          <div className={styles.phoneRail}>
            <main className={styles.phoneMain}>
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
        <PhoneBottomHud />
        <AccountRegistrationModal />
        <ComingSoonModal />
      </div>
    </div>
  );
}
