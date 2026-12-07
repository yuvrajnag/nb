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
  const { user: authUser, openConnectModal } = useAuth();
  const navigate = useNavigate();
  const { currentUser } = data;
  const clipId = useId();

  const isLinked = authUser?.isLinkedMember ?? false;
  const displayName = authUser?.publicDisplayName ?? currentUser.username;
  const displayRole = authUser?.role ?? currentUser.role;
  const rawLevel = authUser ? authUser.level : currentUser.level;
  const effectiveLevel = isLinked ? (rawLevel ?? 1) : null;
  const levelLabel = effectiveLevel === null ? 'LEVEL ∞' : `LEVEL ${effectiveLevel}`;
  const progress = authUser ? authUser.levelProgress : currentUser.levelProgress;
  const rightMetaLabel = isLinked ? `${progress}%` : 'UNLINKED';
  const safeAvatarUrl =
    authUser?.avatarUrl && /^https:\/\//i.test(authUser.avatarUrl)
      ? authUser.avatarUrl
      : null;

  const { style, color } = currentUser.appliedFrame;
  const isCustomOrApplied = style !== 'SOLID' || color !== '#3474F7';
  const frameStroke = isCustomOrApplied ? color : 'var(--line)';
  const frameWidth =
    !isCustomOrApplied ? 1.5 : style === 'DOUBLE' ? 10 : 6;
  const frameDash = style === 'TECH' ? '38 18' : undefined;

  return (
    <aside
      className={styles.hud}
      aria-label={`Player profile: ${displayName}, ${levelLabel}, ${displayRole}`}
    >
      {/* Original inline SVG sci-fi bottom HUD panel + notched square avatar + right angled wing */}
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
          fill="var(--hud-inner)"
          stroke="var(--line)"
          strokeWidth="1.5"
        />

        {/* Inner illuminated chassis */}
        <path
          d="M31 1850H64V1790H178L198 1811H235V1850H1002L1068 1904H864L791 1963H31Z"
          fill="var(--card-art)"
          stroke="var(--accent)"
          strokeWidth="2"
        />

        {/* Bottom-left slanted tick bars */}
        {SLANT_TICKS.map((t) => (
          <path
            key={t.x}
            d={`M${t.x} 1960l6-7h5l-6 7z`}
            fill="var(--accent)"
            opacity={t.opacity}
          />
        ))}

        {/* Left edge tab & bottom center notch */}
        <path d="M31 1885L42 1891V1921L31 1928Z" fill="var(--accent)" />
        <path d="M539 1963L545 1953H576L582 1963Z" fill="var(--accent)" />

        {/* Right chevron marks */}
        {CHEVRONS.map((c) => (
          <path
            key={c.x}
            d={`M${c.x} 1869l10 10l-10 10`}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="4"
            opacity={c.opacity}
          />
        ))}

        {/* Original right lower angled wing */}
        <path
          d="M802 1965L868 1912L1076 1910L1092 1921V1956L1083 1965Z"
          fill="var(--card-top1)"
          stroke="var(--line)"
          strokeWidth="1.5"
        />
        <path
          d="M813 1963L869 1919"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
        />

        {/* Notched square avatar box with real Plato PFP (fallback to silhouette) */}
        <path d="M64 1792H177L197 1813H235V1950H64Z" fill="var(--card-top1)" />
        <g clipPath={`url(#${clipId})`}>
          <circle cx="149" cy="1855" r="32" fill="var(--accent)" />
          <path d="M85 1950C85 1878 213 1878 213 1950Z" fill="var(--accent)" />
          {safeAvatarUrl && (
            <image
              href={safeAvatarUrl}
              x="64"
              y="1792"
              width="171"
              height="158"
              preserveAspectRatio="xMidYMid slice"
            />
          )}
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

      {/* Real HTML user identity, compact role badge & rank progress bar (NO OUT button — Sign Out is in Settings) */}
      <div className={styles.overlay}>
        <div className={styles.topRow}>
          <span className={styles.username}>{displayName}</span>
          <RoleBadge role={displayRole} />
        </div>

        <div className={styles.rankMeta}>
          <span className={styles.level}>{levelLabel}</span>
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

      {/* Sleek Dark-Glass Neon Floating CREATE ACCOUNT CTA on mobile for Watchers */}
      {!isLinked && (
        <button
          type="button"
          className={styles.floatingCreateBtn}
          onClick={() => openConnectModal('connect')}
          aria-label="Create account"
        >
          <span className={styles.floatingCreateRim} aria-hidden="true" />
          <span className={styles.floatingCreateTopFlare} aria-hidden="true" />
          <span className={styles.floatingCreateContent}>
            <svg viewBox="0 0 24 24" fill="none" className={styles.floatingCreateIcon} aria-hidden="true">
              <circle cx="10" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
              <path d="M3.5 19c0-3.2 2.9-5.5 6.5-5.5s6.5 2.3 6.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M18.5 8v5M16 10.5h5" stroke="#96cbff" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>CREATE ACCOUNT</span>
            <span className={styles.floatingCreateArrow} aria-hidden="true">&raquo;</span>
          </span>
        </button>
      )}

      {/* Transparent SETTINGS button fitted directly inside the original SVG bottom-right wing */}
      <button
        type="button"
        className={styles.hudWingBtn}
        onClick={() => navigate('/account')}
        aria-label="Account settings"
      >
        <span className={styles.hudWingLabel}>SETTINGS</span>
      </button>
    </aside>
  );
}
