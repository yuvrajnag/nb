import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { NovaBlazeCrestGroup } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './AboutHeroSection.module.css';

interface AboutHeroSectionProps {
  isDesktop: boolean;
  onJumpTo: (sectionId: string) => void;
}

export function AboutHeroSection({ isDesktop, onJumpTo }: AboutHeroSectionProps) {
  const { data } = useArena();
  const { aboutPage } = data;

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="About Nova Blaze Community"
    >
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
          <g fill="none" stroke="#1B2866" strokeWidth="1.5" opacity="0.55">
            <polygon points="940,30 1090,115 1090,285 940,370 790,285 790,115" />
            <polygon points="940,72 1054,136 1054,264 940,328 826,264 826,136" />
            <line x1="640" y1="0" x2="880" y2="440" />
            <line x1="710" y1="0" x2="950" y2="440" />
            <line x1="780" y1="0" x2="1020" y2="440" />
          </g>
          <g transform="translate(772, 32) scale(0.328)" opacity="0.24">
            <NovaBlazeCrestGroup
              spireFill="#C4C9FB"
              wingFill="#3474F7"
              arcFill="#4E4BDD"
              bladeFill="#2144D2"
            />
          </g>
        </svg>

        <div className={styles.leftCol}>
          <span className={styles.tag}>
            <span className={styles.tagDot} aria-hidden="true" />
            {aboutPage.bannerTag}
          </span>

          <h1 className={styles.titlePrimary}>{aboutPage.titlePrimary}</h1>
          <div className={styles.titleAccent}>{aboutPage.titleAccent}</div>
          <p className={styles.subtitle}>{aboutPage.subtitle}</p>

          <div className={styles.actions}>
            <ChamferButton
              variant="primary"
              className={styles.primaryBtn}
              onClick={() => onJumpTo('staff')}
            >
              MEET THE STAFF
            </ChamferButton>
            <ChamferButton
              variant="outline"
              className={styles.outlineBtn}
              onClick={() => onJumpTo('forms')}
            >
              APPLY &amp; FORMS
            </ChamferButton>
            <ChamferButton
              variant="chip"
              className={styles.backBtn}
              to="/"
            >
              &lt; BACK TO HOME
            </ChamferButton>
          </div>
        </div>

        <div className={styles.rightCol}>
          <div className={styles.statsGrid}>
            {aboutPage.highlights.map((stat) => (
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

      <div className={styles.storyBlock}>
        <SectionHeader title="WHO WE ARE" isDesktop={isDesktop} />

        <ChamferBox
          className={styles.storyCard}
          innerClassName={styles.storyInner}
          accent="both-bevel"
        >
          <p className={styles.storyLead}>{aboutPage.storyLead}</p>
          {aboutPage.storyBody && (
            <p className={styles.storyBody}>{aboutPage.storyBody}</p>
          )}
        </ChamferBox>

        <div className={styles.pillarsGrid}>
          {aboutPage.pillars.map((pillar) => (
            <ChamferBox
              key={pillar.code}
              className={styles.pillarCard}
              innerClassName={styles.pillarInner}
              accent="top-left"
            >
              <span className={styles.pillarCode}>{pillar.code}</span>
              <h3 className={styles.pillarTitle}>{pillar.title}</h3>
              <p className={styles.pillarDesc}>{pillar.description}</p>
            </ChamferBox>
          ))}
        </div>
      </div>
    </section>
  );
}
