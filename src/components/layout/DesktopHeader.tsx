import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { useAuth } from '../../context/AuthContext';
import { useVisualCms } from '../../context/VisualCmsContext';
import { prefetchRoute } from '../../utils/prefetchRoute';
import { ChamferBox } from '../ui/ChamferBox';
import { SquareAvatar } from '../ui/Icons';
import { ManagedBrandLogo } from '../ui/ManagedBrandLogo';
import { RoleBadge } from '../ui/RoleBadge';
import { SoundToggle } from '../ui/SoundToggle';
import { CmsIcon } from '../../features/cms/CmsIcons';
import styles from './DesktopHeader.module.css';

export function DesktopHeader() {
  const { data } = useArena();
  const { user: authUser, openConnectModal } = useAuth();
  const { site, isEditMode, enterEditMode, exitEditMode, openSheet } = useVisualCms();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, brandName, brandSubtitle } = data;

  const navItems = [
    { to: '/', label: site.branding.navLabels.home || 'HOME', end: true },
    { to: '/tournaments', label: site.branding.navLabels.arena || 'ARENA', end: false },
    { to: '/zeno', label: site.branding.navLabels.zeno || 'ZENO', end: false },
  ];

  const isLinked = authUser?.isLinkedMember ?? false;
  const isAdmin = authUser?.isAdmin ?? false;
  const displayName = authUser?.publicDisplayName ?? currentUser.username;
  const displayRole = authUser?.role ?? currentUser.role;
  const rawLevel = authUser ? authUser.level : currentUser.level;
  const effectiveLevel = isLinked ? (rawLevel ?? 1) : null;
  const levelLabel = effectiveLevel === null ? 'LVL ∞' : `LVL ${effectiveLevel}`;
  const progress = authUser ? authUser.levelProgress : currentUser.levelProgress;
  const rightMetaLabel = isLinked ? `${progress}%` : 'UNLINKED';

  return (
    <header className={styles.header}>
      <Link
        to="/"
        className={styles.brand}
        aria-label={`${brandName} Home`}
        onClick={(e) => {
          if (isEditMode) {
            e.preventDefault();
            openSheet({ kind: 'branding', pageKey: 'global', label: 'Logo & Branding' });
          }
        }}
      >
        <ManagedBrandLogo className={styles.logoIcon} placement="header" />
        <span className={styles.brandText}>
          <span className={styles.brandName}>{brandName}</span>
          <span className={styles.brandSub}>{brandSubtitle}</span>
        </span>
      </Link>

      <nav className={styles.nav} aria-label="Primary navigation">
        {navItems.map((item) => (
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
        {isAdmin && (
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `${styles.tab} ${isActive ? styles.tabActive : ''}`
            }
          >
            ADMIN
          </NavLink>
        )}
      </nav>

      <div className={styles.profileWrap}>
        {isAdmin && !location.pathname.startsWith('/admin') && (
          <button
            type="button"
            className={styles.editPageBtn}
            onClick={() => (isEditMode ? exitEditMode() : enterEditMode())}
            title={isEditMode ? 'Exit Visual Edit Mode' : 'Edit this page visually'}
          >
            {isEditMode ? (
              <>
                <CmsIcon name="close" size={12} />
                <span>EXIT EDIT</span>
              </>
            ) : (
              <>
                <CmsIcon name="pencil" size={12} />
                <span>EDIT WEBSITE</span>
              </>
            )}
          </button>
        )}

        {!isLinked && (
          <button
            type="button"
            className={styles.accountBtn}
            onClick={() => openConnectModal('connect')}
          >
            <span className={styles.accountBtnRim} aria-hidden="true" />
            <span className={styles.accountBtnFlare} aria-hidden="true" />
            <span className={styles.accountBtnContent}>
              <svg viewBox="0 0 24 24" fill="none" className={styles.accountBtnIcon} aria-hidden="true">
                <circle cx="10" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
                <path d="M3.5 19c0-3.2 2.9-5.5 6.5-5.5s6.5 2.3 6.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M18.5 8v5M16 10.5h5" stroke="var(--gold)" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span>CREATE ACCOUNT</span>
              <span className={styles.accountBtnArrow} aria-hidden="true">&raquo;</span>
            </span>
          </button>
        )}

        <SoundToggle />

        <button
          type="button"
          className={styles.settingsBtn}
          onClick={() => navigate('/account')}
          title="Account Settings"
          aria-label="Account Settings"
        >
          <span className={styles.settingsInner}>
            <svg viewBox="0 0 24 24" fill="none" className={styles.settingsIcon} aria-hidden="true">
              <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.9" />
              <path
                d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </button>

        <ChamferBox
          className={styles.profileCard}
          innerClassName={styles.profileInner}
          accent="both-square"
          aria-label={`Player profile: ${displayName}, ${levelLabel}, ${displayRole}`}
        >
          <SquareAvatar
            alt={`${displayName} avatar`}
            avatarUrl={authUser?.avatarUrl}
            frameStyle={currentUser.appliedFrame.style}
            frameColor={currentUser.appliedFrame.color}
            avatarColor="var(--accent)"
            bgColor="var(--card-top1)"
            className={styles.profileAvatar}
          />
          <div className={styles.profileInfo}>
            <div className={styles.nameRow}>
              <span className={styles.profileName}>{displayName}</span>
              <RoleBadge role={displayRole} compact />
            </div>

            <div className={styles.rankRow}>
              <span className={styles.profileLevel}>{levelLabel}</span>
              <span className={styles.rankPct}>{rightMetaLabel}</span>
            </div>

            <div
              className={styles.rankTrack}
              role="progressbar"
              aria-label="Rank progress"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={styles.rankFill}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </ChamferBox>
      </div>
    </header>
  );
}
