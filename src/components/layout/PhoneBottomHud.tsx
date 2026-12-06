import { useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { useAuth } from '../../context/AuthContext';
import { RoleBadge } from '../ui/RoleBadge';
import styles from './PhoneBottomHud.module.css';

const SLANT_TICKS = Array.from({ length: 12 }, (_, idx) => ({
  x: 82 + idx * 11,
  opacity: Number((1 - idx * 0.07).toFixed(2)),
}));

const CHEVRONS = [
  { x: 914, opacity: 0.25 },
  { x: 931, opacity: 0.43 },
  { x: 948, opacity: 0.61 },
  { x: 965, opacity: 0.79 },
];

export function PhoneBottomHud() {
  const { data } = useArena();
  const { user: authUser, signOut, openConnectModal } = useAuth();
  const navigate = useNavigate();
  const { currentUser } = data;
  const clipId = useId();

  const displayName = authUser?.publicDisplayName ?? currentUser.username;
  const displayRole = authUser?.role ?? currentUser.role;
  const displayLevel = authUser ? authUser.level : currentUser.level;
  const levelLabel = displayLevel === null ? 'LEVEL ∞' : `LEVEL ${displayLevel}`;
  const progress = authUser ? authUser.levelProgress : currentUser.levelProgress;
  const isLinked = authUser?.isLinkedMember ?? false;

  const { style, color } = currentUser.appliedFrame;
  const isCustomOrApplied = style !== 'SOLID' || color !== '#3474F7';
  const frameStroke = isCustomOrApplied ? color : '#1B2866';
  const frameWidth =
    !isCustomOrApplied ? 1.5 : style === 'DOUBLE' ? 10 : 6;
  const frameDash = style === 'TECH' ? '38 18' : undefined;

  return (
    <aside
      className={styles.hud}
      aria-label={`Player profile: ${displayName}, ${levelLabel}, ${displayRole}`}
    >
      {/* Inline SVG sci-fi bottom HUD panel + notched square avatar */}
      <svg
        viewBox="0 1775 1121 225"
        preserveAspectRatio="none"
        className={styles.hudSvg}
        role="img"
        aria-label={`${displayName} avatar`}
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M64 1792H177L197 1813H235V1950H64Z" />
          </clipPath>
        </defs>

        {/* Outer chassis */}
        <path
          d="M23 1843H54V1781H179L199 1807H243V1840L1001 1842L1098 1919V1958L1086 1970H23Z"
          fill="#050B2F"
          stroke="#1B2866"
          strokeWidth="1.5"
        />

        {/* Inner illuminated chassis */}
        <path
          d="M31 1850H64V1790H178L198 1811H235V1850H1002L1068 1904H864L791 1963H31Z"
          fill="#060D47"
          stroke="#3474F7"
          strokeWidth="2"
        />

        {/* Bottom-left slanted tick bars */}
        {SLANT_TICKS.map((t) => (
          <path
            key={t.x}
            d={`M${t.x} 1960l6-7h5l-6 7z`}
            fill="#3474F7"
            opacity={t.opacity}
          />
        ))}

        {/* Left edge tab & bottom center notch */}
        <path d="M31 1885L42 1891V1921L31 1928Z" fill="#3474F7" />
        <path d="M539 1963L545 1953H576L582 1963Z" fill="#3474F7" />

        {/* Right chevron marks */}
        {CHEVRONS.map((c) => (
          <path
            key={c.x}
            d={`M${c.x} 1869l10 10l-10 10`}
            fill="none"
            stroke="#3474F7"
            strokeWidth="4"
            opacity={c.opacity}
          />
        ))}

        {/* Default NOVA BLAZE square notched avatar */}
        <path d="M64 1792H177L197 1813H235V1950H64Z" fill="#151B6D" />
        <g clipPath={`url(#${clipId})`}>
          <circle cx="149" cy="1845" r="30" fill="#3474F7" />
          <path d="M84 1950C84 1892 214 1892 214 1950Z" fill="#3474F7" />
        </g>

        {/* Live applied frame around square notched avatar */}
        <path
          d="M64 1792H177L197 1813H235V1950H64Z"
          fill="none"
          stroke={frameStroke}
          strokeWidth={frameWidth}
          strokeDasharray={frameDash}
          data-testid="phone-avatar-frame"
          data-frame-style={style}
          data-frame-color={color}
        />
        {isCustomOrApplied && style === 'DOUBLE' && (
          <path
            d="M72 1800H173L193 1821H227V1942H72Z"
            fill="none"
            stroke={color}
            strokeWidth="2"
          />
        )}
      </svg>

      {/* Real HTML user identity, compact role badge & rank progress bar */}
      <div className={styles.overlay}>
        <div className={styles.topRow}>
          <span className={styles.username}>{displayName}</span>
          <RoleBadge role={displayRole} />
          <button
            type="button"
            className={styles.signOutBtn}
            onClick={() => void signOut()}
            aria-label="Sign out"
            title="Sign out"
          >
            OUT
          </button>
        </div>

        <div className={styles.rankMeta}>
          <span className={styles.level}>{levelLabel}</span>
          <span className={styles.rankPct}>
            {displayLevel === null ? 'UNLINKED' : `${progress}%`}
          </span>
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

      {/* Dedicated bottom-right chamfered HUD pocket -> CREATE ACCOUNT / MANAGE ACCOUNT button */}
      <button
        type="button"
        className={`${styles.hudAccountPocket} ${isLinked ? styles.hudAccountPocketVerified : ''}`}
        onClick={() => {
          if (isLinked) navigate('/account');
          else openConnectModal('connect');
        }}
        aria-label={isLinked ? 'Manage account' : 'Create account'}
      >
        <span className={styles.hudAccountLabel}>
          {isLinked ? 'MANAGE ACCOUNT' : 'CREATE ACCOUNT'}
        </span>
      </button>
    </aside>
  );
}
