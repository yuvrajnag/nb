import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useArena } from '../context/ArenaContext';
import { useIsDesktop } from '../hooks/useIsDesktop';
import styles from './RulesPage.module.css';

export function RulesPage() {
  const isDesktop = useIsDesktop();
  const { data } = useArena();
  const { rulesPage } = data;

  return (
    <div className={`${styles.page} ${isDesktop ? styles.desktop : ''}`}>
      {/* Hero Banner */}
      <section className={styles.section} aria-label="Nova Blaze Group Rules">
        <ChamferBox
          className={styles.bannerCard}
          innerClassName={styles.bannerInner}
          accent="both-bevel"
        >
          <svg
            className={styles.bgArt}
            viewBox="0 0 1200 440"
            preserveAspectRatio="xMaxYMid slice"
            aria-hidden="true"
          >
            <g fill="none" stroke="#30245C" strokeWidth="1.5" opacity="0.55">
              <polygon points="940,30 1090,115 1090,285 940,370 790,285 790,115" />
              <line x1="650" y1="0" x2="890" y2="440" />
              <line x1="720" y1="0" x2="960" y2="440" />
            </g>
            <path
              d="M940 94L1032 134V206C1032 268 992 314 940 334C888 314 848 268 848 206V134L940 94Z"
              fill="#B47CFF"
              opacity="0.14"
            />
          </svg>

          <div className={styles.leftCol}>
            <span className={styles.tag}>
              <span className={styles.tagDot} aria-hidden="true" />
              {rulesPage.bannerTag}
            </span>

            <h1 className={styles.titlePrimary}>{rulesPage.titlePrimary}</h1>
            <div className={styles.titleAccent}>{rulesPage.titleAccent}</div>
            <p className={styles.subtitle}>{rulesPage.subtitle}</p>

            <div className={styles.actions}>
              <ChamferButton
                variant="primary"
                className={styles.primaryBtn}
                to="/about?form=support#forms"
              >
                REPORT / SUPPORT
              </ChamferButton>
              <ChamferButton
                variant="outline"
                className={styles.outlineBtn}
                to="/zeno"
              >
                ZENO 2.0 BOT
              </ChamferButton>
              <ChamferButton variant="chip" className={styles.backBtn} to="/">
                &lt; BACK TO HOME
              </ChamferButton>
            </div>
          </div>

          <div className={styles.rightCol}>
            <div className={styles.statsGrid}>
              {rulesPage.highlights.map((stat) => (
                <ChamferBox
                  key={stat.label}
                  className={styles.statTile}
                  innerClassName={styles.statInner}
                >
                  <span className={styles.statLabel}>{stat.label}</span>
                  <span
                    className={`${styles.statValue} ${stat.accent ? styles.statAccent : ''}`}
                  >
                    {stat.value}
                  </span>
                </ChamferBox>
              ))}
            </div>
          </div>
        </ChamferBox>
      </section>

      {/* Rule Sections */}
      {rulesPage.sections.map((group) => {
        const accentClass =
          group.accent === 'gold'
            ? styles.accentGold
            : group.accent === 'purple'
              ? styles.accentPurple
              : styles.accentGreen;

        return (
          <section
            key={group.id}
            className={`${styles.section} ${accentClass}`}
            aria-label={group.title}
          >
            <SectionHeader title={group.title} isDesktop={isDesktop} />

            <div className={styles.rulesGrid}>
              {group.rules.map((rule) => (
                <ChamferBox
                  key={rule.code}
                  className={styles.ruleCard}
                  innerClassName={styles.ruleInner}
                  accent="top-left"
                >
                  <div className={styles.ruleHeader}>
                    <span className={styles.ruleCode}>{rule.code}</span>
                    {rule.penalty && (
                      <span className={styles.penaltyChip}>{rule.penalty}</span>
                    )}
                  </div>

                  <h3 className={styles.ruleTitle}>{rule.title}</h3>
                  <p className={styles.ruleDesc}>{rule.description}</p>
                </ChamferBox>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
