import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { AboutHexBadge } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './AboutSection.module.css';

interface AboutSectionProps {
  isDesktop: boolean;
}

export function AboutSection({ isDesktop }: AboutSectionProps) {
  const { data } = useArena();
  const { about } = data;

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label={about.sectionTitle}
    >
      <SectionHeader title={about.sectionTitle} isDesktop={isDesktop} />

      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent={isDesktop ? 'both-bevel' : 'top-left'}
      >
        {isDesktop && <AboutHexBadge className={styles.desktopBadge} />}

        <div className={styles.copy}>
          <h3 className={styles.headline}>{about.headline}</h3>
          <p className={styles.lineOne}>{about.lineOne}</p>
          <p className={styles.lineTwo}>{about.lineTwo}</p>

          {!isDesktop && (
            <div className={styles.phoneCtaWrap}>
              <ChamferButton
                variant="primary"
                className={styles.ctaBtn}
                to="/about"
              >
                {about.ctaLabel}
              </ChamferButton>
              <ChamferButton
                variant="outline"
                className={styles.rulesBtn}
                to="/rules"
              >
                RULES
              </ChamferButton>
            </div>
          )}
        </div>

        {isDesktop ? (
          <div className={styles.desktopActions}>
            <ChamferButton
              variant="primary"
              className={styles.ctaBtn}
              to="/about"
            >
              {about.ctaLabel}
            </ChamferButton>
            <ChamferButton
              variant="outline"
              className={styles.rulesBtn}
              to="/rules"
            >
              RULES
            </ChamferButton>
          </div>
        ) : (
          <AboutHexBadge doubleRing className={styles.phoneBadge} />
        )}
      </ChamferBox>
    </section>
  );
}
