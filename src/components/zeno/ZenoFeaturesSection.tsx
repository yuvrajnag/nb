import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './ZenoFeaturesSection.module.css';

interface ZenoFeaturesSectionProps {
  isDesktop: boolean;
}

export function ZenoFeaturesSection({ isDesktop }: ZenoFeaturesSectionProps) {
  const { data } = useArena();
  const { features, rankTiers, roadmap } = data.zeno;

  return (
    <div className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}>
      {/* Core Features */}
      <section aria-label="Zeno 2.0 core features">
        <SectionHeader title="CORE SYSTEMS & FEATURES" isDesktop={isDesktop} />

        <div className={styles.featuresGrid}>
          {features.map((feat) => {
            const eyebrowClass =
              feat.accent === 'gold'
                ? styles.eyebrowGold
                : feat.accent === 'purple'
                  ? styles.eyebrowPurple
                  : styles.eyebrowGreen;
            const bulletClass =
              feat.accent === 'gold'
                ? styles.bulletGold
                : feat.accent === 'purple'
                  ? styles.bulletPurple
                  : '';

            return (
              <ChamferBox
                key={feat.id}
                as="article"
                className={styles.featCard}
                innerClassName={styles.featInner}
                accent="both-bevel"
              >
                <span className={eyebrowClass}>{feat.eyebrow}</span>
                <h3 className={styles.featTitle}>{feat.title}</h3>
                <p className={styles.featDesc}>{feat.description}</p>
                <ul className={styles.highlights}>
                  {feat.highlights.map((line) => (
                    <li key={line} className={styles.highlightItem}>
                      <span
                        className={`${styles.bullet} ${bulletClass}`}
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </ChamferBox>
            );
          })}
        </div>
      </section>

      {/* XP Rank Progression Tiers */}
      <section aria-label="Zeno 2.0 XP rank tiers">
        <SectionHeader title="XP RANK TIERS" isDesktop={isDesktop} />

        <ChamferBox className={styles.rankCard} innerClassName={styles.rankInner}>
          <div className={styles.rankMeta}>
            <span>250 XP PER LEVEL  ·  45S CHAT COOLDOWN</span>
            <span className={styles.rankMetaAccent}>
              MARRIED COUPLES EARN +10% XP
            </span>
          </div>

          <ol className={styles.tiersGrid} aria-label="Zeno rank progression ladder">
            {rankTiers.map((tier) => {
              const isApex = tier.minLevel >= 21;
              return (
                <li key={tier.title}>
                  <ChamferBox
                    className={`${styles.tierBox} ${isApex ? styles.tierApex : ''}`}
                    innerClassName={styles.tierInner}
                  >
                    <span className={styles.tierLevel}>
                      LVL {String(tier.minLevel).padStart(2, '0')}
                      {isApex ? '+' : ''}
                    </span>
                    <span className={styles.tierTitle}>{tier.title}</span>
                  </ChamferBox>
                </li>
              );
            })}
          </ol>
        </ChamferBox>
      </section>

      {/* System Status & Roadmap */}
      <section aria-label="Zeno 2.0 system status and rollout">
        <SectionHeader title="SYSTEM STATUS & ROLLOUT" isDesktop={isDesktop} />

        <ChamferBox
          className={styles.roadmapCard}
          innerClassName={styles.roadmapInner}
        >
          {roadmap.map((row) => {
            const statusClass =
              row.status === 'LIVE'
                ? styles.stLive
                : row.status === 'ROLLING OUT'
                  ? styles.stRolling
                  : styles.stHold;

            return (
              <ChamferBox
                key={row.phase}
                className={styles.roadRow}
                innerClassName={styles.roadInner}
              >
                {isDesktop ? (
                  <>
                    <span className={styles.roadPhase}>{row.phase}</span>
                    <span className={styles.roadModule}>{row.module}</span>
                    <span className={styles.roadScope}>{row.scope}</span>
                    <span className={`${styles.roadStatus} ${statusClass}`}>
                      <span className={styles.statusDot} aria-hidden="true" />
                      <span>{row.status}</span>
                    </span>
                  </>
                ) : (
                  <>
                    <div className={styles.roadTopPhone}>
                      <span className={styles.roadPhase}>
                        {row.phase} // {row.module}
                      </span>
                      <span className={`${styles.roadStatus} ${statusClass}`}>
                        <span className={styles.statusDot} aria-hidden="true" />
                        <span>{row.status}</span>
                      </span>
                    </div>
                    <p className={styles.roadScope}>{row.scope}</p>
                  </>
                )}
              </ChamferBox>
            );
          })}
        </ChamferBox>
      </section>
    </div>
  );
}
