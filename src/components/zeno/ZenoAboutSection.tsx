import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { SectionHeader } from '../ui/SectionHeader';
import { ZenoDancingRobot } from './ZenoDancingRobot';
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
      aria-label="About Zeno"
    >
      <SectionHeader title="ABOUT ZENO" isDesktop={isDesktop} />

      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent="both-bevel"
      >
        <div className={styles.topRow}>
          <div className={styles.robotStage}>
            <ZenoDancingRobot className={styles.robotSvg} />
          </div>

          <div className={styles.copy}>
            <div className={styles.badgeRow}>
              <span className={styles.eyebrowPill}>
                PLATO&apos;S 1ST &amp; MOST ADVANCED AI BOT
              </span>
              <span className={styles.comingSoonPill}>
                INSTA &amp; DISCORD BOT · COMING SOON
              </span>
            </div>

            <h3 className={styles.headline}>{zeno.aboutHeadline}</h3>
            <p className={styles.lineOne}>{zeno.aboutLineOne}</p>
            <p className={styles.lineTwo}>{zeno.aboutLineTwo}</p>
          </div>
        </div>

        <div className={styles.patchGrid} aria-label="Zeno highlights">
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
