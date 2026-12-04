import { ChamferBox } from '../ui/ChamferBox';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './CurrentTournamentSection.module.css';

interface CurrentTournamentSectionProps {
  isDesktop: boolean;
}

export function CurrentTournamentSection({
  isDesktop,
}: CurrentTournamentSectionProps) {
  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Nova Blaze Arena"
    >
      <SectionHeader title="NOVA BLAZE ARENA" isDesktop={isDesktop} />

      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent={isDesktop ? 'both-square' : 'both-bevel'}
      >
        <img
          src={
            isDesktop
              ? '/banners/banner-events.webp'
              : '/banners/banner-events-sm.webp'
          }
          srcSet="/banners/banner-events-sm.webp 800w, /banners/banner-events.webp 1024w"
          sizes="(min-width: 1024px) 92vw, 94vw"
          width={1024}
          height={352}
          alt="Nova Blaze Community — Play. Win. Rise Together. Tournaments, Giveaways & Contests"
          loading="eager"
          decoding="async"
          draggable={false}
          className={styles.bannerImg}
        />
      </ChamferBox>
    </section>
  );
}
