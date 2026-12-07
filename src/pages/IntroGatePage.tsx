import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NovaBlazeCrest } from '../components/ui/Icons';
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

export function IntroGatePage() {
  const { isSigningIn, authError, signInWithGoogle } = useAuth();

  return (
    <div className={styles.viewport} data-page="intro-gate">
      {/* Deep space obsidian atmosphere, diagonal laser beams & starfield */}
      <div className={styles.bgAtmosphere} aria-hidden="true" />
      <div className={styles.bgStarfield} aria-hidden="true" />
      <div className={styles.beamLeft} aria-hidden="true" />
      <div className={styles.beamRight} aria-hidden="true" />
      <div className={styles.scanLine} aria-hidden="true" />

      {/* Glowing planetary horizon rising cleanly from bottom */}
      <div className={styles.planetWrap} aria-hidden="true">
        <div className={styles.planetGlow} />
        <div className={styles.planetBody} />
      </div>

      {/* Top HUD Bar */}
      <header className={styles.topBar}>
        <div className={styles.topBrand}>
          <NovaBlazeCrest variant="compact" className={styles.topCrest} />
          <span className={styles.brandDivider} aria-hidden="true" />
          <span className={styles.topWordmark}>NOVA BLAZE</span>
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
              <g className={styles.orbitOuter}>
                <circle
                  cx="210"
                  cy="210"
                  r="192"
                  stroke="rgba(116, 174, 248, 0.22)"
                  strokeWidth="1"
                  strokeDasharray="3 7"
                />
                <path
                  d="M72 78 A192 192 0 0 1 255 24"
                  stroke="rgba(116, 174, 248, 0.85)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M368 258 A192 192 0 0 1 224 401"
                  stroke="#3474F7"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </g>

              <g className={styles.orbitInner}>
                <circle
                  cx="210"
                  cy="210"
                  r="152"
                  stroke="rgba(52, 116, 247, 0.25)"
                  strokeWidth="1"
                />
                <path
                  d="M110 100 A152 152 0 0 1 210 58"
                  stroke="#74AEF8"
                  strokeWidth="1.6"
                />
                <path
                  d="M310 320 A152 152 0 0 1 210 362"
                  stroke="#3474F7"
                  strokeWidth="1.6"
                />
              </g>

              {/* Cardinal reticle ticks */}
              <path
                d="M210 4V22M210 398V416M4 210H22M398 210H416"
                stroke="#74AEF8"
                strokeWidth="1.8"
                strokeOpacity="0.8"
              />
            </svg>

            <div className={styles.crestCore}>
              <NovaBlazeCrest variant="metallic" className={styles.heroCrest} />
            </div>
          </div>
        </section>

        <section className={styles.heroCol} aria-label="Sign in to Nova Blaze">
          <h1 className={`${styles.title} ${styles.reveal1}`}>
            NOVA <span className={styles.titleAccent}>BLAZE</span>
          </h1>

          <div className={`${styles.taglineRow} ${styles.reveal2}`}>
            <span className={styles.taglineLine} aria-hidden="true" />
            <p className={styles.tagline}>REDEFINING THE ART OF GAMING</p>
            <span className={styles.taglineLine} aria-hidden="true" />
          </div>

          <div className={styles.opticalFlare} aria-hidden="true" />

          <div className={`${styles.subtitleRow} ${styles.reveal3}`}>
            <span className={styles.slashMark} aria-hidden="true">/</span>
            <p className={styles.desc}>Your arena. Your community. Your legacy.</p>
            <span className={styles.slashMark} aria-hidden="true">/</span>
          </div>

          {/* Dark Glass Sci-Fi Access Frame */}
          <div className={`${styles.gateFrame} ${styles.reveal4}`}>
            <span className={styles.gateTopFlare} aria-hidden="true" />
            <span className={styles.gateCornerTL} aria-hidden="true" />
            <span className={styles.gateCornerBR} aria-hidden="true" />

            <div className={styles.gateInner}>
              <p className={styles.gateHint}>
                Discover tournaments, explore rankings and connect with the community.
              </p>

              <button
                type="button"
                className={styles.googleBtn}
                onClick={signInWithGoogle}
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
                    {isSigningIn ? 'AUTHENTICATING...' : 'SIGN IN WITH GOOGLE'}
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
        <span className={styles.footerText}>BUILT FOR PLAYERS. POWERED BY ZENO.</span>
      </footer>
    </div>
  );
}
