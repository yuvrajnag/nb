import { useArena } from '../../context/ArenaContext';
import { useVisualCms } from '../../context/VisualCmsContext';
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
  const { site } = useVisualCms();
  const { about } = data;
  const ctaUrl = site.home.aboutCtaUrl || '/about';
  const secUrl = site.home.aboutSecondaryUrl || '/rules';
  const secLabel = site.home.aboutSecondaryLabel || 'RULES';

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
          <p className={styles.subtext}>
            {about.lineOne} {about.lineTwo}
          </p>

          {!isDesktop && (
            <div className={styles.phoneCtaWrap}>
              <ChamferButton
                variant="primary"
                className={styles.ctaBtn}
                to={ctaUrl}
              >
                {about.ctaLabel}
              </ChamferButton>
              <ChamferButton
                variant="outline"
                className={styles.rulesBtn}
                to={secUrl}
              >
                {secLabel}
              </ChamferButton>
            </div>
          )}
        </div>

        {isDesktop ? (
          <div className={styles.desktopActions}>
            <ChamferButton
              variant="primary"
              className={styles.ctaBtn}
              to={ctaUrl}
            >
              {about.ctaLabel}
            </ChamferButton>
            <ChamferButton
              variant="outline"
              className={styles.rulesBtn}
              to={secUrl}
            >
              {secLabel}
            </ChamferButton>
          </div>
        ) : (
          <AboutHexBadge doubleRing className={styles.phoneBadge} />
        )}
      </ChamferBox>
    </section>
  );
}
