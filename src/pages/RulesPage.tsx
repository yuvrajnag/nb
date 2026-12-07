import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useArena } from '../context/ArenaContext';
import { useVisualCms } from '../context/VisualCmsContext';
import { EditablePencil } from '../features/cms/EditableRegion';
import { useIsDesktop } from '../hooks/useIsDesktop';
import styles from './RulesPage.module.css';

export function RulesPage() {
  const isDesktop = useIsDesktop();
  const { data } = useArena();
  const { openSheet } = useVisualCms();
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
            viewBox="0 0 360 360"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="rulesShieldGrad" x1="180" y1="22" x2="180" y2="338" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#74AEF8" stopOpacity="0.32" />
                <stop offset="56%" stopColor="#3474F7" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#2526A3" stopOpacity="0.1" />
              </linearGradient>
            </defs>
            {/* Clean Sentinel Shield watermark */}
            <g>
              <path
                d="M180 26L300 76V174C300 254 248 312 180 338C112 312 60 254 60 174V76L180 26Z"
                fill="url(#rulesShieldGrad)"
                stroke="#74AEF8"
                strokeOpacity="0.3"
                strokeWidth="2.5"
              />
              <path
                d="M180 56L274 96V172C274 236 232 284 180 306C128 284 86 236 86 172V96L180 56Z"
                fill="none"
                stroke="#C4C9FB"
                strokeOpacity="0.22"
                strokeWidth="2"
              />
              <path
                d="M134 180L166 212L232 144"
                fill="none"
                stroke="#C4C9FB"
                strokeOpacity="0.34"
                strokeWidth="15"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </g>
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
              <EditablePencil
                label="Rules"
                onClick={() => openSheet({ kind: 'rules', pageKey: 'rules', label: 'Edit Rules & Categories' })}
              />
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
