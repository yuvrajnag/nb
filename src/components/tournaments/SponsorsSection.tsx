import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './SponsorsSection.module.css';

interface SponsorsSectionProps {
  isDesktop: boolean;
}

export function SponsorsSection({ isDesktop }: SponsorsSectionProps) {
  const { data } = useArena();

  const titleSponsor = data.sponsors.find((s) => s.tier === 'title');
  const partners = data.sponsors.filter((s) => s.tier === 'partner');

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Sponsors"
    >
      <SectionHeader title="SPONSORS" isDesktop={isDesktop} />

      {titleSponsor && (
        <ChamferBox className={styles.titleCard} innerClassName={styles.titleInner}>
          <span className={styles.titleName}>{titleSponsor.name}</span>
          {titleSponsor.subtitle && (
            <span className={styles.titleSub}>{titleSponsor.subtitle}</span>
          )}
        </ChamferBox>
      )}

      <div className={styles.partnerGrid}>
        {partners.map((partner) => (
          <ChamferBox
            key={partner.id}
            className={styles.partnerCard}
            innerClassName={styles.partnerInner}
          >
            <span>{partner.name}</span>
          </ChamferBox>
        ))}
      </div>

      <div className={styles.ctaWrap}>
        <ChamferButton
          variant="outline"
          className={styles.ctaBtn}
          to="/about?form=sponsor#forms"
        >
          BECOME A SPONSOR
        </ChamferButton>
      </div>
    </section>
  );
}
