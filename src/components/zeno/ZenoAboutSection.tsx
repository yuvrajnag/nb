import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { AboutHexBadge } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './ZenoAboutSection.module.css';

interface ZenoAboutSectionProps {
  isDesktop: boolean;
}

export function ZenoAboutSection({ isDesktop }: ZenoAboutSectionProps) {
  const { data } = useArena();
  const { zeno } = data;

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="About Zeno 2.0"
    >
      <SectionHeader title="ABOUT ZENO 2.0" isDesktop={isDesktop} />

      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent="both-bevel"
      >
        <div className={styles.topRow}>
          {isDesktop && <AboutHexBadge doubleRing className={styles.badge} />}

          <div className={styles.copy}>
            <h3 className={styles.headline}>{zeno.aboutHeadline}</h3>
            <p className={styles.lineOne}>{zeno.aboutLineOne}</p>
            <p className={styles.lineTwo}>{zeno.aboutLineTwo}</p>
          </div>

          {!isDesktop && <AboutHexBadge doubleRing className={styles.badge} />}
        </div>

        <div className={styles.patchGrid} aria-label="Zeno 2.0 highlights">
          {zeno.patchHighlights.map((highlight, idx) => (
            <ChamferBox
              key={highlight}
              className={styles.patchBox}
              innerClassName={styles.patchInner}
            >
              <span className={styles.patchNum}>
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className={styles.patchText}>{highlight}</span>
            </ChamferBox>
          ))}
        </div>
      </ChamferBox>
    </section>
  );
}
