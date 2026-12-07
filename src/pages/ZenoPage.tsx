import { ZenoAboutSection } from '../components/zeno/ZenoAboutSection';
import { ZenoBannerSection } from '../components/zeno/ZenoBannerSection';
import { ZenoCommandsSection } from '../components/zeno/ZenoCommandsSection';
import { ZenoFeaturesSection } from '../components/zeno/ZenoFeaturesSection';
import { ZenoGamesSection } from '../components/zeno/ZenoGamesSection';
import { ZenoStickersSection } from '../components/zeno/ZenoStickersSection';
import { useVisualCms } from '../context/VisualCmsContext';
import { CustomSectionRenderer, EditableSection } from '../features/cms/EditableRegion';
import type { PageSectionConfig } from '../features/cms/siteModel';
import { useIsDesktop } from '../hooks/useIsDesktop';

export function ZenoPage() {
  const isDesktop = useIsDesktop();
  const { site, openSheet } = useVisualCms();
  const sections = site.pageSections.zeno ?? [];

  const renderSection = (sec: PageSectionConfig) => {
    switch (sec.type) {
      case 'zeno-banner':
        return <ZenoBannerSection isDesktop={isDesktop} />;
      case 'zeno-about':
        return <ZenoAboutSection isDesktop={isDesktop} />;
      case 'zeno-commands':
        return <ZenoCommandsSection isDesktop={isDesktop} />;
      case 'zeno-games':
        return <ZenoGamesSection isDesktop={isDesktop} />;
      case 'zeno-stickers':
        return <ZenoStickersSection isDesktop={isDesktop} />;
      case 'zeno-features':
        return <ZenoFeaturesSection isDesktop={isDesktop} />;
      default:
        return <CustomSectionRenderer section={sec} isDesktop={isDesktop} />;
    }
  };

  return (
    <>
      {sections.map((sec, idx) => (
        <EditableSection
          key={sec.id}
          pageKey="zeno"
          section={sec}
          index={idx}
          total={sections.length}
          isDesktop={isDesktop}
          onEdit={() =>
            sec.type.startsWith('custom-')
              ? openSheet({ kind: 'custom-section', pageKey: 'zeno', id: sec.id, label: `Edit ${sec.label}` })
              : openSheet({ kind: 'zeno', pageKey: 'zeno', label: `Edit ${sec.label}` })
          }
        >
          {renderSection(sec)}
        </EditableSection>
      ))}
    </>
  );
}
