import type { ReactNode } from 'react';
import styles from './SectionHeader.module.css';

interface SectionHeaderProps {
  title: string;
  isDesktop: boolean;
  showDivider?: boolean;
  viewAllLabel?: string;
  onViewAll?: () => void;
  rightSlot?: ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  isDesktop,
  showDivider = true,
  viewAllLabel,
  onViewAll,
  rightSlot,
  className = '',
}: SectionHeaderProps) {
  return (
    <div
      className={`${styles.header} ${isDesktop ? styles.desktop : ''} ${className}`}
    >
      <div className={styles.titleGroup}>
        <span className={styles.bar} aria-hidden="true" />
        <h2 className={styles.title}>{title}</h2>
      </div>
      {isDesktop && showDivider && <span className={styles.divider} aria-hidden="true" />}
      {rightSlot ? (
        <div className={styles.action}>{rightSlot}</div>
      ) : viewAllLabel && onViewAll ? (
        <div className={styles.action}>
          <button
            type="button"
            className={styles.viewAllBtn}
            onClick={onViewAll}
          >
            {viewAllLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}
