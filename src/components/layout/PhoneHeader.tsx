import { Link, NavLink } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { useVisualCms } from '../../context/VisualCmsContext';
import { prefetchRoute } from '../../utils/prefetchRoute';
import { ChamferBox } from '../ui/ChamferBox';
import { PlayersIcon } from '../ui/Icons';
import { ManagedBrandLogo } from '../ui/ManagedBrandLogo';
import { SoundToggle } from '../ui/SoundToggle';
import { CmsIcon } from '../../features/cms/CmsIcons';
import styles from './PhoneHeader.module.css';

export function PhoneHeader() {
  const { data } = useArena();
  const { site, isAdmin, isEditMode, enterEditMode, openSheet } = useVisualCms();

  const navItems = [
    { to: '/', label: site.branding.navLabels.home || 'HOME', end: true },
    { to: '/tournaments', label: site.branding.navLabels.arena || 'ARENA', end: false },
    { to: '/zeno', label: site.branding.navLabels.zeno || 'ZENO', end: false },
  ];

  return (
    <header className={styles.header}>
      {/* Inline SVG sci-fi top bezel frame (frame only; all UI controls below are real HTML) */}
      <svg
        viewBox="54 0 1013 270"
        preserveAspectRatio="none"
        className={styles.frameSvg}
        aria-hidden="true"
      >
        <rect x="74" y="82" width="973" height="188" fill="var(--bg, #010615)" />
        <path
          d="M74 146V270M1047 146V270"
          fill="none"
          stroke="var(--line, #1B2866)"
          strokeWidth="1.5"
        />
        <path
          d="M74 146V82L96 61H171"
          fill="none"
          stroke="var(--accent, #3474F7)"
          strokeWidth="3"
        />
        <path
          d="M171 61H424L447 81H673L696 61H951"
          fill="none"
          stroke="var(--line, #1B2866)"
          strokeWidth="1.5"
        />
        <path
          d="M951 61H1025L1047 82V146"
          fill="none"
          stroke="var(--accent, #3474F7)"
          strokeWidth="3"
        />
        <path d="M514 61H608L596 67H526Z" fill="var(--accent, #3474F7)" />
      </svg>

      <div className={styles.content}>
        <div className={styles.topRow}>
          <Link
            to="/"
            className={styles.brand}
            aria-label={`${data.brandName} Home`}
            onClick={(e) => {
              if (isEditMode) {
                e.preventDefault();
                openSheet({ kind: 'branding', pageKey: 'global', label: 'Logo & Branding' });
              }
            }}
          >
            <ManagedBrandLogo className={styles.logoIcon} placement="mobile" />
            <span className={styles.brandText}>
              <span className={styles.brandName}>{data.brandName}</span>
              <span className={styles.brandSub}>{data.brandSubtitle}</span>
            </span>
          </Link>

          <div className={styles.topRight}>
            {isAdmin && !isEditMode && (
              <button
                type="button"
                onClick={enterEditMode}
                aria-label="Edit Website"
                title="Edit Website"
                style={{
                  minWidth: 32,
                  height: 32,
                  padding: '0 8px',
                  clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                  background: 'linear-gradient(180deg, var(--accent) 0%, var(--accent-deep) 100%)',
                  border: '1px solid var(--gold)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-display)',
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  boxShadow: '0 0 12px rgba(var(--accent-rgb), 0.5)',
                }}
              >
                <CmsIcon name="pencil" size={14} />
              </button>
            )}
            <SoundToggle compact />
            <ChamferBox
              className={styles.playersPill}
              innerClassName={styles.playersInner}
              aria-label={`${data.playersJoined.toLocaleString()} players joined`}
            >
              <PlayersIcon className={styles.playersIcon} />
              <div className={styles.playersText}>
                <span className={styles.playersCount}>
                  {data.playersJoined.toLocaleString()}
                </span>
                <span className={styles.playersLabel}>PLAYERS JOINED</span>
              </div>
            </ChamferBox>
          </div>
        </div>

        <nav className={styles.nav} aria-label="Primary navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onTouchStart={() => prefetchRoute(item.to)}
              onFocus={() => prefetchRoute(item.to)}
              className={({ isActive }) =>
                `${styles.tab} ${isActive ? styles.tabActive : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
