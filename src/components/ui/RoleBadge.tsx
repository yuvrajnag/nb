import type { UserRole } from '../../types/arena';
import styles from './RoleBadge.module.css';

interface RoleBadgeProps {
  role: UserRole;
  compact?: boolean;
  className?: string;
}

const ROLE_CLASS: Record<UserRole, string> = {
  OWNER: styles.owner,
  DEV: styles.dev,
  STAFF: styles.staff,
  MEMBER: styles.member,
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
