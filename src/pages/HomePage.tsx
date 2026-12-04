import { AboutSection } from '../components/home/AboutSection';
import { BannerCarousel } from '../components/home/BannerCarousel';
import { FaqSection } from '../components/home/FaqSection';
import { HomeEventsSection } from '../components/home/HomeEventsSection';
import { LatestUpdatesSection } from '../components/home/LatestUpdatesSection';
import { LeaderboardSection } from '../components/home/LeaderboardSection';
import { NovaBlazeThemeSection } from '../components/home/NovaBlazeThemeSection';
import { useIsDesktop } from '../hooks/useIsDesktop';

export function HomePage() {
  const isDesktop = useIsDesktop();

  return (
    <>
      <BannerCarousel isDesktop={isDesktop} />
      <AboutSection isDesktop={isDesktop} />
      <HomeEventsSection isDesktop={isDesktop} />
      <NovaBlazeThemeSection isDesktop={isDesktop} />
      <LatestUpdatesSection isDesktop={isDesktop} />
      <LeaderboardSection isDesktop={isDesktop} />
      <FaqSection isDesktop={isDesktop} />
    </>
  );
}
