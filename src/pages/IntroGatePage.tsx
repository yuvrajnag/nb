import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useVisualCms } from '../context/VisualCmsContext';
import { EditablePencil } from '../features/cms/EditableRegion';
import { ManagedBrandLogo } from '../components/ui/ManagedBrandLogo';
import styles from './IntroGatePage.module.css';

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className={styles.googleIcon} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.85Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.61H1.29a12 12 0 0 0 0 10.78l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.29 6.61l3.99 3.09C6.23 6.86 8.88 4.75 12 4.75Z"
      />
    </svg>
  );
}

export function IntroGatePage({ adminEditPreview = false }: { adminEditPreview?: boolean }) {
  const { isSigningIn, authError, signInWithGoogle } = useAuth();
  const { site, isPreviewMode, openSheet } = useVisualCms();
  const intro = site.intro;

  return (
    <div className={styles.viewport} data-page="intro-gate">
      {/* Deep space obsidian atmosphere, diagonal laser beams & starfield */}
      <div className={styles.bgAtmosphere} aria-hidden="true" />
      <div className={styles.bgStarfield} aria-hidden="true" />
      <div className={styles.beamLeft} aria-hidden="true" />
      <div className={styles.beamRight} aria-hidden="true" />
      <div className={styles.scanLine} aria-hidden="true" />

      {/* Cinematic Deep-Space Planetary Horizon SVG with atmospheric nebula & optical apex flare */}
      {intro.showPlanet !== false && (
      <div className={styles.planetWrap} aria-hidden="true">
        <svg
          viewBox="0 0 1440 360"
          preserveAspectRatio="xMidYMax slice"
          className={styles.planetSvg}
          fill="none"
        >
          <defs>
            <radialGradient id="nbAtmosCorona" cx="50%" cy="18%" r="55%">
              <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.65" />
              <stop offset="22%" stopColor="var(--accent)" stopOpacity="0.34" />
              <stop offset="52%" stopColor="var(--accent-deep)" stopOpacity="0.14" />
              <stop offset="100%" stopColor="var(--bg)" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nbPlanetSurface" cx="50%" cy="6%" r="72%">
              <stop offset="0%" stopColor="var(--accent-deep)" stopOpacity="0.88" />
              <stop offset="18%" stopColor="var(--card)" stopOpacity="0.96" />
              <stop offset="48%" stopColor="var(--outer)" stopOpacity="1" />
              <stop offset="100%" stopColor="var(--bg)" stopOpacity="1" />
            </radialGradient>
            <linearGradient id="nbRimLaser" x1="12%" y1="0%" x2="88%" y2="0%">
              <stop offset="0%" stopColor="var(--accent-deep)" stopOpacity="0" />
              <stop offset="22%" stopColor="var(--accent)" stopOpacity="0.65" />
              <stop offset="46%" stopColor="var(--gold)" stopOpacity="0.98" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="54%" stopColor="var(--gold)" stopOpacity="0.98" />
              <stop offset="78%" stopColor="var(--accent)" stopOpacity="0.65" />
              <stop offset="100%" stopColor="var(--accent-deep)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="nbCloudBand1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0" />
              <stop offset="35%" stopColor="var(--gold)" stopOpacity="0.22" />
              <stop offset="65%" stopColor="var(--accent)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="nbCloudBand2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--gold)" stopOpacity="0" />
              <stop offset="50%" stopColor="var(--gold)" stopOpacity="0.2" />
              <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
            </linearGradient>
            <filter id="nbSoftBlur" x="-15%" y="-25%" width="130%" height="150%">
              <feGaussianBlur stdDeviation="14" />
            </filter>
            <filter id="nbRimBlur" x="-10%" y="-40%" width="120%" height="180%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
            <clipPath id="nbPlanetClip">
              <path d="M-120 360 Q720 62 1560 360 Z" />
            </clipPath>
          </defs>

          {/* Outer atmospheric bloom above the planet curve */}
          <ellipse cx="720" cy="215" rx="680" ry="155" fill="url(#nbAtmosCorona)" filter="url(#nbSoftBlur)" />

          {/* Faint upper orbital telemetry arc */}
          <path
            d="M190 250 Q720 112 1250 250"
            stroke="rgba(var(--highlight-rgb), 0.22)"
            strokeWidth="1"
            strokeDasharray="4 10"
          />

          {/* Main planetary silhouette */}
          <path d="M-120 360 Q720 62 1560 360 Z" fill="url(#nbPlanetSurface)" />

          {/* Curved volumetric nebula / cloud wisps clipped cleanly to the planet surface */}
          <g clipPath="url(#nbPlanetClip)">
            <path
              d="M80 286 Q560 154 1140 248 Q1280 272 1420 315 L1420 360 L80 360 Z"
              fill="url(#nbCloudBand1)"
              filter="url(#nbSoftBlur)"
            />
            <path
              d="M240 264 Q720 176 1210 268"
              stroke="url(#nbCloudBand2)"
              strokeWidth="18"
              filter="url(#nbSoftBlur)"
            />
            <path
              d="M360 310 Q720 225 1090 308"
              stroke="rgba(var(--highlight-rgb), 0.14)"
              strokeWidth="10"
              filter="url(#nbSoftBlur)"
            />
          </g>

          {/* Soft atmospheric halo + razor-sharp luminous limb */}
          <path d="M-60 342 Q720 68 1500 342" stroke="url(#nbRimLaser)" strokeWidth="7" filter="url(#nbRimBlur)" />
          <path d="M-60 342 Q720 68 1500 342" stroke="url(#nbRimLaser)" strokeWidth="2" />

          {/* Optical apex flare sitting precisely on the illuminated horizon crest */}
          <ellipse cx="720" cy="205" rx="160" ry="8" fill="url(#nbRimLaser)" filter="url(#nbRimBlur)" opacity="0.9" />
          <ellipse cx="720" cy="205" rx="54" ry="2.2" fill="#FFFFFF" opacity="0.95" />
        </svg>
      </div>
      )}

      {/* Top HUD Bar */}
      <header className={styles.topBar}>
        <div className={styles.topBrand}>
          <ManagedBrandLogo placement="intro" className={styles.topCrest} />
          <span className={styles.brandDivider} aria-hidden="true" />
          <span className={styles.topWordmark}>{site.branding.siteName}</span>
        </div>

        <nav className={styles.legalPill} aria-label="Legal links">
          <Link to="/privacy" className={styles.legalLink}>
            PRIVACY
          </Link>
          <Link to="/terms" className={styles.legalLink}>
            TERMS
          </Link>
        </nav>
      </header>

      {/* Centerpiece Showcase (responsive vertical on mobile, balanced widescreen on laptop) */}
      <main className={styles.main}>
        <section className={styles.visualCol} aria-hidden="true">
          <div className={styles.orbitalStage}>
            <div className={styles.orbitalAura} />
            <svg viewBox="0 0 420 420" fill="none" className={styles.orbitalSvg}>
              <defs>
                <linearGradient id="nbArcGlow1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="50%" stopColor="var(--gold)" />
                  <stop offset="100%" stopColor="var(--accent)" />
                </linearGradient>
                <linearGradient id="nbArcGlow2" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="var(--gold)" />
                  <stop offset="100%" stopColor="var(--accent-deep)" />
                </linearGradient>
                <filter id="nbHudGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Precision graduated aerospace degree-tick ring */}
              <g className={styles.orbitTicks}>
                <circle
                  cx="210"
                  cy="210"
                  r="198"
                  stroke="rgba(var(--highlight-rgb), 0.28)"
                  strokeWidth="6"
                  strokeDasharray="1.6 32.95"
                />
                <circle
                  cx="210"
                  cy="210"
                  r="192"
                  stroke="rgba(var(--accent-rgb), 0.2)"
                  strokeWidth="1"
                />
              </g>

              {/* Outer glowing cyber-arc segments (exact circles) */}
              <g className={styles.orbitOuter} filter="url(#nbHudGlow)">
                <circle
                  cx="210"
                  cy="210"
                  r="182"
                  stroke="url(#nbArcGlow1)"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeDasharray="150 421.77"
                  strokeDashoffset="20"
                />
                <circle
                  cx="210"
                  cy="210"
                  r="182"
                  stroke="rgba(var(--highlight-rgb), 0.55)"
                  strokeWidth="1.2"
                  strokeDasharray="24 14 6 527.77"
                  strokeDashoffset="220"
                />
              </g>

              {/* Counter-rotating inner telemetry ring */}
              <g className={styles.orbitInner}>
                <circle
                  cx="210"
                  cy="210"
                  r="156"
                  stroke="rgba(var(--accent-rgb), 0.22)"
                  strokeWidth="1"
                  strokeDasharray="3 8"
                />
                <circle
                  cx="210"
                  cy="210"
                  r="148"
                  stroke="url(#nbArcGlow2)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="105 359.95"
                  strokeDashoffset="80"
                  filter="url(#nbHudGlow)"
                />
                <circle
                  cx="210"
                  cy="210"
                  r="134"
                  stroke="rgba(var(--highlight-rgb), 0.16)"
                  strokeWidth="1"
                />
              </g>

              {/* Static precision crosshair & diagonal lock-on ticks */}
              <path
                d="M210 4V20M210 400V416M4 210H20M400 210H416"
                stroke="var(--gold)"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.88"
              />
              <path
                d="M78 78L88 88M342 78L332 88M78 342L88 332M342 342L332 332"
                stroke="var(--accent)"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.55"
              />
            </svg>

            <div className={styles.crestCore}>
              {intro.artworkUrl ? (
                <img src={intro.artworkUrl} alt={site.branding.siteName} className={styles.heroCrest} style={{ objectFit: 'contain' }} />
              ) : (
                <ManagedBrandLogo placement="intro" className={styles.heroCrest} />
              )}
            </div>
          </div>
        </section>

        <section className={styles.heroCol} aria-label="Sign in to Nova Blaze">
          {adminEditPreview && !isPreviewMode && (
            <div style={{ marginBottom: 10 }}>
              <EditablePencil
                label="Intro Sign-In Page"
                onClick={() => openSheet({ kind: 'intro', pageKey: 'intro', label: 'Edit Intro Sign-In Page' })}
              />
            </div>
          )}

          <h1 className={`${styles.title} ${styles.reveal1}`}>
            {intro.titleFirst} <span className={styles.titleAccent}>{intro.titleSecond}</span>
          </h1>

          <div className={`${styles.taglineRow} ${styles.reveal2}`}>
            <span className={styles.taglineLine} aria-hidden="true" />
            <p className={styles.tagline}>{intro.tagline}</p>
            <span className={styles.taglineLine} aria-hidden="true" />
          </div>

          <div className={styles.opticalFlare} aria-hidden="true" />

          <div className={`${styles.subtitleRow} ${styles.reveal3}`}>
            <span className={styles.slashMark} aria-hidden="true">/</span>
            <p className={styles.desc}>{intro.subtitle}</p>
            <span className={styles.slashMark} aria-hidden="true">/</span>
          </div>

          {/* Dark Glass Sci-Fi Access Frame */}
          <div className={`${styles.gateFrame} ${styles.reveal4}`}>
            <span className={styles.gateTopFlare} aria-hidden="true" />
            <span className={styles.gateCornerTL} aria-hidden="true" />
            <span className={styles.gateCornerBR} aria-hidden="true" />

            <div className={styles.gateInner}>
              <p className={styles.gateHint}>{intro.gateHint}</p>

              <button
                type="button"
                className={styles.googleBtn}
                onClick={adminEditPreview ? undefined : signInWithGoogle}
                disabled={isSigningIn}
              >
                <span className={styles.googleBtnRim} aria-hidden="true" />
                <span className={styles.googleBtnTopGlow} aria-hidden="true" />
                <span className={styles.googleBtnBottomGlow} aria-hidden="true" />
                <span className={styles.googleBtnSheen} aria-hidden="true" />

                <span className={styles.googleBtnContent}>
                  <GoogleMark />
                  <span className={styles.googleBtnDiv} aria-hidden="true" />
                  <span className={styles.googleBtnText}>
                    {isSigningIn ? 'AUTHENTICATING...' : intro.signInLabel || 'SIGN IN WITH GOOGLE'}
                  </span>
                  <span className={styles.googleBtnArrows} aria-hidden="true">
                    &raquo;
                  </span>
                </span>
              </button>

              {authError && (
                <p className={styles.errorBanner} role="alert">
                  {authError}
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Bottom Telemetry Signature */}
      <footer className={styles.footer}>
        <div className={styles.footerDivider} aria-hidden="true">
          <span className={styles.footerHairline} />
          <span className={styles.footerTicks}>///</span>
          <span className={styles.footerHairline} />
        </div>
        <span className={styles.footerText}>{intro.footerText}</span>
      </footer>
    </div>
  );
}
