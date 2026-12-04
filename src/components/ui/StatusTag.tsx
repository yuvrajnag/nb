import type { EventStatus } from '../../types/arena';
import styles from './StatusTag.module.css';

interface StatusTagProps {
  status: EventStatus;
  isDesktop: boolean;
  className?: string;
}

export function StatusTag({ status, isDesktop, className = '' }: StatusTagProps) {
  const variantClass =
    status === 'LIVE'
      ? styles.live
      : status === 'UPCOMING'
        ? styles.upcoming
        : status === 'COMING SOON'
          ? styles.comingSoon
          : styles.over;

  return (
    <span
      className={`${styles.tag} ${variantClass} ${isDesktop ? styles.desktop : ''} ${className}`}
    >
      <span className={styles.inner}>
        {status === 'LIVE' && (
          <span className={`${styles.dot} live-dot-pulse`} aria-hidden="true" />
        )}
        <span>{status}</span>
      </span>
    </span>
  );
}
