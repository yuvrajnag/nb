import { Link, NavLink } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { useAuth } from '../../context/AuthContext';
import { prefetchRoute } from '../../utils/prefetchRoute';
import { ChamferBox } from '../ui/ChamferBox';
import { BrandHexLogo, SquareAvatar } from '../ui/Icons';
import { RoleBadge } from '../ui/RoleBadge';
import { SoundToggle } from '../ui/SoundToggle';
import styles from './DesktopHeader.module.css';

const NAV_ITEMS = [
  { to: '/', label: 'HOME', end: true },
  { to: '/tournaments', label: 'ARENA', end: false },
  { to: '/zeno', label: 'ZENO', end: false },
];

export function DesktopHeader() {
  const { data } = useArena();
  const { user: authUser, signOut } = useAuth();
  const { currentUser, brandName, brandSubtitle } = data;
  const displayName = authUser?.givenName || currentUser.username;

  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand} aria-label={`${brandName} Home`}>
        <BrandHexLogo className={styles.logoIcon} />
        <span className={styles.brandText}>
          <span className={styles.brandName}>{brandName}</span>
          <span className={styles.brandSub}>{brandSubtitle}</span>
        </span>
      </Link>

      <nav className={styles.nav} aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onMouseEnter={() => prefetchRoute(item.to)}
            onFocus={() => prefetchRoute(item.to)}
            className={({ isActive }) =>
              `${styles.tab} ${isActive ? styles.tabActive : ''}`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className={styles.profileWrap}>
        <SoundToggle />
        <button
          type="button"
          className={styles.signOutBtn}
          onClick={signOut}
          title="Sign out"
          aria-label="Sign out"
        >
          <svg viewBox="0 0 24 24" fill="none" className={styles.signOutIcon} aria-hidden="true">
            <path
              d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <ChamferBox
          className={styles.profileCard}
          innerClassName={styles.profileInner}
          accent="both-square"
          aria-label={`Player profile: ${displayName}, Level ${currentUser.level} (${currentUser.levelProgress}% to next level), ${currentUser.role}`}
        >
          <SquareAvatar
            alt={currentUser.avatarAlt}
            frameStyle={currentUser.appliedFrame.style}
            frameColor={currentUser.appliedFrame.color}
            avatarColor="#3474F7"
            bgColor="#151B6D"
            className={styles.profileAvatar}
          />
          <div className={styles.profileInfo}>
            <div className={styles.nameRow}>
              <span className={styles.profileName}>{displayName}</span>
              <RoleBadge role={currentUser.role} compact />
            </div>

            <div className={styles.rankRow}>
              <span className={styles.profileLevel}>
                LVL {currentUser.level}
              </span>
              <span className={styles.rankPct}>
                {currentUser.levelProgress}%
              </span>
            </div>

            <div
              className={styles.rankTrack}
              role="progressbar"
              aria-label={`Level ${currentUser.level} rank progress`}
              aria-valuenow={currentUser.levelProgress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={styles.rankFill}
                style={{ width: `${currentUser.levelProgress}%` }}
              />
            </div>
          </div>
        </ChamferBox>
      </div>
    </header>
  );
}
