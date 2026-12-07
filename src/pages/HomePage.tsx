import { AboutSection } from '../components/home/AboutSection';
import { BannerCarousel } from '../components/home/BannerCarousel';
import { FaqSection } from '../components/home/FaqSection';
import { HomeEventsSection } from '../components/home/HomeEventsSection';
import { LatestUpdatesSection } from '../components/home/LatestUpdatesSection';
import { LeaderboardSection } from '../components/home/LeaderboardSection';
import { NovaBlazeThemeSection } from '../components/home/NovaBlazeThemeSection';
import { useVisualCms } from '../context/VisualCmsContext';
import { CustomSectionRenderer, EditableSection } from '../features/cms/EditableRegion';
import type { PageSectionConfig } from '../features/cms/siteModel';
import { useIsDesktop } from '../hooks/useIsDesktop';

export function HomePage() {
  const isDesktop = useIsDesktop();
  const { site, openSheet } = useVisualCms();
  const sections = site.pageSections.home ?? [];

  const renderSection = (sec: PageSectionConfig) => {
    switch (sec.type) {
      case 'home-banners':
        return <BannerCarousel isDesktop={isDesktop} />;
      case 'home-about':
        return <AboutSection isDesktop={isDesktop} />;
      case 'home-events':
        return <HomeEventsSection isDesktop={isDesktop} />;
      case 'home-theme-kit':
        return <NovaBlazeThemeSection isDesktop={isDesktop} />;
      case 'home-updates':
        return <LatestUpdatesSection isDesktop={isDesktop} />;
      case 'home-leaderboard':
        return <LeaderboardSection isDesktop={isDesktop} />;
      case 'home-faq':
        return <FaqSection isDesktop={isDesktop} />;
      default:
        return <CustomSectionRenderer section={sec} isDesktop={isDesktop} />;
    }
  };

  const handleEditSection = (sec: PageSectionConfig) => {
    switch (sec.type) {
      case 'home-banners':
        openSheet({ kind: 'banner', pageKey: 'home', label: 'Edit Banner Carousel' });
        break;
      case 'home-about':
        openSheet({ kind: 'home-about', pageKey: 'home', label: 'Edit About NOVA BLAZE' });
        break;
      case 'home-events':
        openSheet({ kind: 'event', pageKey: 'events', label: 'Add / Manage Event' });
        break;
      case 'home-theme-kit':
        openSheet({ kind: 'home-theme-kit', pageKey: 'home', label: 'Edit Community Theme Kit' });
        break;
      case 'home-updates':
        openSheet({ kind: 'home-updates', pageKey: 'home', label: 'Edit Latest Updates' });
        break;
      case 'home-faq':
        openSheet({ kind: 'home-faq', pageKey: 'home', label: 'Edit FAQ' });
        break;
      case 'home-leaderboard':
        openSheet({ kind: 'zeno', pageKey: 'zeno', label: 'Leaderboard & Zeno' });
        break;
      default:
        openSheet({ kind: 'custom-section', pageKey: 'home', id: sec.id, label: `Edit ${sec.label}` });
        break;
    }
  };

  return (
    <>
      {sections.map((sec, idx) => (
        <EditableSection
          key={sec.id}
          pageKey="home"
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
