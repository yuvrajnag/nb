import { useNavigate } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { useVisualCms } from '../../context/VisualCmsContext';
import { EditablePencil } from '../../features/cms/EditableRegion';
import type { QuickLinkItem } from '../../types/arena';
import { ChamferBox } from '../ui/ChamferBox';
import { ChevronRightIcon, QuickLinkLogo } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './QuickLinksSection.module.css';

interface QuickLinksSectionProps {
  isDesktop: boolean;
}

export function QuickLinksSection({ isDesktop }: QuickLinksSectionProps) {
  const { data, openComingSoon } = useArena();
  const { openSheet } = useVisualCms();
  const navigate = useNavigate();

  const handleLinkClick = (item: QuickLinkItem) => {
    const dest = item.destination;
    if (dest.type === 'route') {
      navigate(dest.path);
      return;
    }
    if (dest.type === 'anchor') {
      const target = document.getElementById(dest.anchorId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    if (dest.type === 'coming_soon') {
      openComingSoon(dest.featureName);
    }
  };

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Quick links"
    >
      <SectionHeader
        title="QUICK LINKS"
        isDesktop={isDesktop}
        rightSlot={
          <EditablePencil
            label="Quick Links"
            onClick={() => openSheet({ kind: 'quicklinks', pageKey: 'global', label: 'Edit Quick Links' })}
          />
        }
      />

      <nav className={styles.grid} aria-label="Quick links">
        {data.quickLinks.map((item) => {
          const cardInner = (
            <ChamferBox className={styles.card} innerClassName={styles.inner}>
              <QuickLinkLogo icon={item.icon} className={styles.logoIcon} />
              <span className={styles.label}>{item.label}</span>
              <ChevronRightIcon className={styles.chevron} />
            </ChamferBox>
          );

          if (item.destination.type === 'external') {
            return (
              <a
                key={item.id}
                href={item.destination.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.linkBtn}
              >
                {cardInner}
              </a>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              className={styles.linkBtn}
              onClick={() => handleLinkClick(item)}
            >
              {cardInner}
            </button>
          );
        })}
      </nav>
    </section>
  );
}
