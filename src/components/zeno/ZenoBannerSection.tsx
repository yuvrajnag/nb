import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { ZenoHeadEmblem } from './ZenoHeadEmblem';
import styles from './ZenoBannerSection.module.css';

interface ZenoBannerSectionProps {
  isDesktop: boolean;
}

export function ZenoBannerSection({ isDesktop }: ZenoBannerSectionProps) {
  const { data } = useArena();
  const { zeno } = data;

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Zeno AI bot overview banner"
    >
      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent={isDesktop ? 'both-square' : 'both-bevel'}
      >
        <div className={styles.ambientGlow} aria-hidden="true" />

        <div className={styles.leftCol}>
          <span className={styles.tag}>
            <span className={`${styles.liveDot} live-dot-pulse`} aria-hidden="true" />
            <span>{zeno.bannerTag}</span>
          </span>

          <div className={styles.titleBlock}>
            <div>
              <h1 className={styles.titlePrimary}>{zeno.bannerTitlePrimary}</h1>
              <p className={styles.titleAccent}>{zeno.bannerTitleAccent}</p>
            </div>
          </div>

          <p className={styles.subtitle}>{zeno.bannerSubtitle}</p>

          <div className={styles.actionsRow}>
          <div className={styles.actions}>
            <ChamferButton
              variant="primary"
              className={styles.primaryBtn}
              onClick={() => scrollTo('zeno-commands')}
            >
              EXPLORE COMMANDS
            </ChamferButton>
            <ChamferButton
              variant="outline"
              className={styles.outlineBtn}
              onClick={() => scrollTo('zeno-games')}
            >
              GAME GRID
            </ChamferButton>
          </div>
            {!isDesktop && <ZenoHeadEmblem className={styles.phoneHeadEmblem} />}
          </div>
        </div>

        {isDesktop && (
          <div className={styles.rightVisual} aria-hidden="true">
            <ZenoHeadEmblem className={styles.desktopHeadEmblem} />
          </div>
        )}
      </ChamferBox>
    </section>
  );
}
