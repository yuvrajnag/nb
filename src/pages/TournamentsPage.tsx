import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { BracketSection } from '../components/tournaments/BracketSection';
import { CurrentTournamentSection } from '../components/tournaments/CurrentTournamentSection';
import { FrameCreationSection } from '../components/tournaments/FrameCreationSection';
import { ProfileContestSection } from '../components/tournaments/ProfileContestSection';
import { SpinWheelSection } from '../components/tournaments/SpinWheelSection';
import { TournamentsEventsSection } from '../components/tournaments/TournamentsEventsSection';
import { WalletSection } from '../components/tournaments/WalletSection';
import { WinnersClaimsSection } from '../components/tournaments/WinnersClaimsSection';
import { useIsDesktop } from '../hooks/useIsDesktop';
import styles from './TournamentsPage.module.css';

export function TournamentsPage() {
  const isDesktop = useIsDesktop();
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace('#', '');

    const scrollToTarget = (behavior: ScrollBehavior) => {
      const el = document.getElementById(id);
      if (!el) return;
      const scroller = document.getElementById('arena-scroll');
      if (scroller) {
        const scrollerRect = scroller.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const targetTop = Math.max(
          0,
          scroller.scrollTop + (elRect.top - scrollerRect.top) - 20,
        );
        scroller.scrollTo({ top: targetTop, behavior });
      } else {
        el.scrollIntoView({ behavior, block: 'start' });
      }
    };

    const raf = window.requestAnimationFrame(() => scrollToTarget('smooth'));
    // Re-align once images/fonts settle so it never lands short (e.g. on Bracket)
    const settleTimer = window.setTimeout(() => scrollToTarget('smooth'), 220);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
    };
  }, [location.hash]);

  return (
    <>
      <CurrentTournamentSection isDesktop={isDesktop} />
      <TournamentsEventsSection isDesktop={isDesktop} />
      <BracketSection isDesktop={isDesktop} />
      <WalletSection isDesktop={isDesktop} />
      <WinnersClaimsSection isDesktop={isDesktop} />

      {isDesktop ? (
        <div className={styles.spinContestRow}>
          <SpinWheelSection isDesktop />
          <ProfileContestSection isDesktop />
        </div>
      ) : (
        <>
          <SpinWheelSection isDesktop={false} />
          <ProfileContestSection isDesktop={false} />
        </>
      )}

      <FrameCreationSection isDesktop={isDesktop} />
    </>
  );
}
