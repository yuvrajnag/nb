import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ChamferBox } from '../components/ui/ChamferBox';
import { NovaBlazeCrest } from '../components/ui/Icons';
import { ZenoHeadEmblem } from '../components/zeno/ZenoHeadEmblem';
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
      <div className={styles.bgAtmosphere} aria-hidden="true" />
      <div className={styles.bgGrid} aria-hidden="true" />
      <div className={styles.scanLine} aria-hidden="true" />

      <div className={styles.hudFrame} aria-hidden="true">
        <span className={styles.cornerTL} />
        <span className={styles.cornerTR} />
        <span className={styles.cornerBL} />
        <span className={styles.cornerBR} />
      </div>

      <header className={styles.topBar}>
        <div className={styles.topBrand}>
          <NovaBlazeCrest variant="compact" className={styles.topCrest} />
          <span className={styles.topWordmark}>NOVA BLAZE</span>
        </div>
        <nav className={styles.legalLinks} aria-label="Legal links">
          <Link to="/privacy" className={styles.legalLink}>
            PRIVACY
          </Link>
          <Link to="/terms" className={styles.legalLink}>
            TERMS
          </Link>
        </nav>
      </header>

      <main className={styles.main}>
        <section className={styles.heroCol} aria-label="Enter Nova Blaze">
          <div className={`${styles.kicker} ${styles.reveal1}`}>
            <span className={styles.kickerLine} aria-hidden="true" />
            <span>THE PLATO COMMUNITY EXPERIENCE</span>
          </div>

          <h1 className={`${styles.title} ${styles.reveal2}`}>
            NOVA <span className={styles.titleAccent}>BLAZE</span>
          </h1>

          <p className={`${styles.tagline} ${styles.reveal3}`}>
            REDEFINING THE ART OF GAMING
          </p>

          <p className={`${styles.desc} ${styles.reveal3}`}>
            Where competition meets community. Enter the arena, challenge the
            best, and build your legacy alongside Zeno 2.0.
          </p>

          <ChamferBox
            className={`${styles.gateCard} ${styles.reveal4}`}
            innerClassName={styles.gateInner}
            accent="both-bevel"
          >
            <div className={styles.gateHeader}>
              <span className={styles.gateEyebrow}>ENTER THE ARENA</span>
            </div>

            <button
              type="button"
              className={styles.googleBtn}
              onClick={() => signInWithGoogle(false)}
              disabled={isSigningIn}
            >
              <span className={styles.googleBtnSheen} aria-hidden="true" />
              <GoogleMark />
              <span className={styles.googleBtnText}>
                {isSigningIn ? 'AUTHENTICATING...' : 'SIGN IN WITH GOOGLE'}
              </span>
            </button>

            <button
              type="button"
              className={styles.createAccountBtn}
              onClick={() => signInWithGoogle(true)}
              disabled={isSigningIn}
            >
              CREATE ACCOUNT
            </button>

            {authError && (
              <p className={styles.errorBanner} role="alert">
                {authError}
              </p>
            )}

            <p className={styles.gateHint}>
              Explore as a Watcher or link your Plato profile to unlock your
              player identity.
            </p>
          </ChamferBox>
        </section>

        <section className={styles.visualCol} aria-hidden="true">
          <div className={styles.orbitalStage}>
            <svg viewBox="0 0 420 420" fill="none" className={styles.orbitalSvg}>
              <g className={styles.orbitOuter}>
                <circle
                  cx="210"
                  cy="210"
                  r="192"
                  stroke="rgba(52, 116, 247, 0.24)"
                  strokeWidth="1"
                  strokeDasharray="6 8"
                />
                <path
                  d="M210 18 A192 192 0 0 1 364 96"
                  stroke="#3474F7"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M210 402 A192 192 0 0 1 56 324"
                  stroke="#74AEF8"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </g>

              <g className={styles.orbitInner}>
                <circle
                  cx="210"
                  cy="210"
                  r="146"
                  stroke="rgba(116, 174, 248, 0.22)"
                  strokeWidth="1"
                />
                <path
                  d="M90 126 A146 146 0 0 1 210 64"
                  stroke="#74AEF8"
                  strokeWidth="2"
                />
                <path
                  d="M330 294 A146 146 0 0 1 210 356"
                  stroke="#3474F7"
                  strokeWidth="2"
                />
              </g>

              <path
                d="M210 6V24M210 396V414M6 210H24M396 210H414"
                stroke="#3474F7"
                strokeWidth="1.5"
                strokeOpacity="0.65"
              />
            </svg>

            <div className={styles.crestCore}>
              <NovaBlazeCrest variant="metallic" className={styles.heroCrest} />
            </div>

            <div className={styles.zenoDock}>
              <ZenoHeadEmblem className={styles.zenoFace} />
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <span>BUILT FOR PLAYERS. POWERED BY ZENO.</span>
      </footer>
    </div>
  );
}
