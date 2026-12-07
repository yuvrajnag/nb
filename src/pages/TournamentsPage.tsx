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
import { useVisualCms } from '../context/VisualCmsContext';
import { CustomSectionRenderer, EditableSection } from '../features/cms/EditableRegion';
import type { PageSectionConfig } from '../features/cms/siteModel';
import { useIsDesktop } from '../hooks/useIsDesktop';
import styles from './TournamentsPage.module.css';

export function TournamentsPage() {
  const isDesktop = useIsDesktop();
  const location = useLocation();
  const { site, openSheet } = useVisualCms();
  const sections = site.pageSections.arena ?? [];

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
    const settleTimer = window.setTimeout(() => scrollToTarget('smooth'), 220);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
    };
  }, [location.hash]);

  const renderSection = (sec: PageSectionConfig) => {
    switch (sec.type) {
      case 'arena-current':
        return <CurrentTournamentSection isDesktop={isDesktop} />;
      case 'arena-events':
        return <TournamentsEventsSection isDesktop={isDesktop} />;
      case 'arena-bracket':
        return <BracketSection isDesktop={isDesktop} />;
      case 'arena-wallet':
        return <WalletSection isDesktop={isDesktop} />;
      case 'arena-winners':
        return <WinnersClaimsSection isDesktop={isDesktop} />;
      case 'arena-spin-contest':
        return isDesktop ? (
          <div className={styles.spinContestRow}>
            <SpinWheelSection isDesktop />
            <ProfileContestSection isDesktop />
          </div>
        ) : (
          <>
            <SpinWheelSection isDesktop={false} />
            <ProfileContestSection isDesktop={false} />
          </>
        );
      case 'arena-frames':
        return <FrameCreationSection isDesktop={isDesktop} />;
      default:
        return <CustomSectionRenderer section={sec} isDesktop={isDesktop} />;
    }
  };

  const handleEditSection = (sec: PageSectionConfig) => {
    if (sec.type === 'arena-frames') {
      openSheet({ kind: 'frame', pageKey: 'arena', label: 'Edit Frame Studio' });
    } else if (sec.type === 'arena-spin-contest') {
      openSheet({ kind: 'contest', pageKey: 'contests', label: 'Edit Creative Contest' });
    } else if (sec.type === 'arena-events') {
      openSheet({ kind: 'event', pageKey: 'events', label: 'Add / Edit Event' });
    } else if (sec.type.startsWith('custom-')) {
      openSheet({ kind: 'custom-section', pageKey: 'arena', id: sec.id, label: `Edit ${sec.label}` });
    } else {
      openSheet({ kind: 'arena-section', pageKey: 'arena', label: `Edit ${sec.label}` });
    }
  };

  return (
    <>
      {sections.map((sec, idx) => (
        <EditableSection
          key={sec.id}
          pageKey="arena"
          section={sec}
          index={idx}
          total={sections.length}
          isDesktop={isDesktop}
          onEdit={() => handleEditSection(sec)}
        >
          {renderSection(sec)}
        </EditableSection>
      ))}
    </>
  );
}
