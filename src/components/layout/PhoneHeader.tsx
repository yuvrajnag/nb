import { Link, NavLink } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { prefetchRoute } from '../../utils/prefetchRoute';
import { ChamferBox } from '../ui/ChamferBox';
import { BrandHexLogo, PlayersIcon } from '../ui/Icons';
import { SoundToggle } from '../ui/SoundToggle';
import styles from './PhoneHeader.module.css';

const NAV_ITEMS = [
  { to: '/', label: 'HOME', end: true },
  { to: '/tournaments', label: 'ARENA', end: false },
  { to: '/zeno', label: 'ZENO', end: false },
];

export function PhoneHeader() {
  const { data } = useArena();

  return (
    <header className={styles.header}>
      {/* Inline SVG sci-fi top bezel frame (frame only; all UI controls below are real HTML) */}
      <svg
        viewBox="54 0 1013 270"
        preserveAspectRatio="none"
        className={styles.frameSvg}
        aria-hidden="true"
      >
        <rect x="74" y="82" width="973" height="188" fill="#010615" />
        <path
          d="M74 146V270M1047 146V270"
          fill="none"
          stroke="#1B2866"
          strokeWidth="1.5"
        />
        <path
          d="M74 146V82L96 61H171"
          fill="none"
          stroke="#3474F7"
          strokeWidth="3"
        />
        <path
          d="M171 61H424L447 81H673L696 61H951"
          fill="none"
          stroke="#1B2866"
          strokeWidth="1.5"
        />
        <path
          d="M951 61H1025L1047 82V146"
          fill="none"
          stroke="#3474F7"
          strokeWidth="3"
        />
        <path d="M514 61H608L596 67H526Z" fill="#3474F7" />
      </svg>

      <div className={styles.content}>
        <div className={styles.topRow}>
          <Link
            to="/"
            className={styles.brand}
            aria-label={`${data.brandName} Home`}
          >
            <BrandHexLogo className={styles.logoIcon} />
            <span className={styles.brandText}>
              <span className={styles.brandName}>{data.brandName}</span>
              <span className={styles.brandSub}>{data.brandSubtitle}</span>
            </span>
          </Link>

          <div className={styles.topRight}>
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
          {NAV_ITEMS.map((item) => (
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
