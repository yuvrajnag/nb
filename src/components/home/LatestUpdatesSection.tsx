import { useNavigate } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChevronRightIcon } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './LatestUpdatesSection.module.css';

interface LatestUpdatesSectionProps {
  isDesktop: boolean;
}

export function LatestUpdatesSection({ isDesktop }: LatestUpdatesSectionProps) {
  const { data, openComingSoon } = useArena();
  const navigate = useNavigate();

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Latest updates"
    >
      <SectionHeader
        title="LATEST UPDATES"
        isDesktop={isDesktop}
        viewAllLabel="VIEW ALL >"
        onViewAll={() =>
          openComingSoon(
            'Community News & Updates',
            'The full changelog and announcements archive is coming soon.',
          )
        }
      />

      <div className={styles.list}>
        {data.updates.map((item) => (
          <button
            key={item.id}
            type="button"
            className={styles.cardBtn}
            onClick={() => {
              if (item.destinationRoute) {
                navigate(item.destinationRoute);
                return;
              }
              openComingSoon(
                item.title,
                `${item.subtitle}. Full announcement details are coming soon.`,
              );
            }}
          >
            <ChamferBox className={styles.card} innerClassName={styles.inner}>
              <ChamferBox
                className={styles.badgeBox}
                innerClassName={styles.badgeInner}
              >
                <span>{item.badge}</span>
              </ChamferBox>

              <div className={styles.copy}>
                <h3 className={styles.title}>{item.title}</h3>
                <p className={styles.subtitle}>{item.subtitle}</p>
              </div>

              <ChevronRightIcon className={styles.chevron} />
            </ChamferBox>
          </button>
        ))}
      </div>
    </section>
  );
}
