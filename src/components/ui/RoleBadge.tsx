import type { UserRole } from '../../types/arena';
import styles from './RoleBadge.module.css';

interface RoleBadgeProps {
  role: UserRole;
  compact?: boolean;
  className?: string;
}

const ROLE_CLASS: Record<UserRole, string> = {
  FOUNDER: styles.owner,
  OWNER: styles.owner,
  ADMIN: styles.dev,
  DEV: styles.dev,
  MODERATOR: styles.staff,
  STAFF: styles.staff,
  VOLUNTEER: styles.staff,
  MEMBER: styles.member,
  WATCHER: styles.watcher,
};

export function RoleBadge({
  role,
  compact = false,
  className = '',
}: RoleBadgeProps) {
  return (
    <span
      className={`${styles.badge} ${ROLE_CLASS[role]} ${compact ? styles.compact : ''} ${className}`}
      data-role={role}
    >
      <span className={styles.inner}>{role}</span>
    </span>
  );
}
