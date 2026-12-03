import { ZenoAboutSection } from '../components/zeno/ZenoAboutSection';
import { ZenoBannerSection } from '../components/zeno/ZenoBannerSection';
import { ZenoCommandsSection } from '../components/zeno/ZenoCommandsSection';
import { ZenoFeaturesSection } from '../components/zeno/ZenoFeaturesSection';
import { ZenoGamesSection } from '../components/zeno/ZenoGamesSection';
import { ZenoStickersSection } from '../components/zeno/ZenoStickersSection';
import { useIsDesktop } from '../hooks/useIsDesktop';

export function ZenoPage() {
  const isDesktop = useIsDesktop();

  return (
    <>
      <ZenoBannerSection isDesktop={isDesktop} />
      <ZenoAboutSection isDesktop={isDesktop} />
      <ZenoCommandsSection isDesktop={isDesktop} />
      <ZenoGamesSection isDesktop={isDesktop} />
      <ZenoStickersSection isDesktop={isDesktop} />
      <ZenoFeaturesSection isDesktop={isDesktop} />
    </>
  );
}
