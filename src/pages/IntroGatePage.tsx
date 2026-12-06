import { useAuth } from '../context/AuthContext';
import { ChamferBox } from '../components/ui/ChamferBox';
import { NovaBlazeCrest } from '../components/ui/Icons';
import { ZenoHeadEmblem } from '../components/zeno/ZenoHeadEmblem';
import styles from './IntroGatePage.module.css';

function GoogleMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      className={styles.googleIcon}
      aria-hidden="true"
    >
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
      {/* Subtle architectural perspective grid + radial ambient depth */}
      <div className={styles.bgAtmosphere} aria-hidden="true" />
      <div className={styles.bgGrid} aria-hidden="true" />
      <div className={styles.scanLine} aria-hidden="true" />

      {/* Outer HUD precision frame */}
      <div className={styles.hudFrame} aria-hidden="true">
        <span className={styles.cornerTL} />
        <span className={styles.cornerTR} />
        <span className={styles.cornerBL} />
        <span className={styles.cornerBR} />
      </div>

      {/* Top minimal telemetry header */}
      <header className={styles.topBar}>
        <div className={styles.topBrand}>
          <NovaBlazeCrest variant="compact" className={styles.topCrest} />
          <span className={styles.topWordmark}>NOVA BLAZE</span>
        </div>
        <div className={styles.statusPill}>
          <span className={`${styles.liveDot} live-dot-pulse`} aria-hidden="true" />
          <span>ZENO 2.0 · ONLINE</span>
        </div>
      </header>

      {/* Main split showcase */}
      <main className={styles.main}>
        {/* Left: Editorial Hero + Google Access Module */}
        <section className={styles.heroCol} aria-label="Nova Blaze sign in">
          <div className={`${styles.kicker} ${styles.reveal1}`}>
            <span className={styles.kickerLine} aria-hidden="true" />
            <span>PLATO GAMING COMMUNITY</span>
          </div>

          <h1 className={`${styles.title} ${styles.reveal2}`}>
            NOVA <span className={styles.titleAccent}>BLAZE</span>
          </h1>

          <p className={`${styles.tagline} ${styles.reveal3}`}>
            REDESIGNING THE ART OF GAMING
          </p>

          <p className={`${styles.desc} ${styles.reveal3}`}>
            Tournaments, live Zeno 2.0 rankings, Frame Studio, and community
            events — engineered for Plato&apos;s sharpest arena.
          </p>

          <div className={`${styles.metricsRow} ${styles.reveal4}`}>
            <div className={styles.metric}>
              <span className={styles.metricVal}>813</span>
              <span className={styles.metricLabel}>MEMBERS</span>
            </div>
            <span className={styles.metricDiv} aria-hidden="true" />
            <div className={styles.metric}>
              <span className={styles.metricVal}>459</span>
              <span className={styles.metricLabel}>RANKED</span>
            </div>
            <span className={styles.metricDiv} aria-hidden="true" />
            <div className={styles.metric}>
              <span className={styles.metricVal}>ZENO 2.0</span>
              <span className={styles.metricLabel}>AI ENGINE</span>
            </div>
          </div>

          <ChamferBox
            className={`${styles.gateCard} ${styles.reveal5}`}
            innerClassName={styles.gateInner}
            accent="both-bevel"
          >
            <div className={styles.gateHeader}>
              <span className={styles.gateEyebrow}>ARENA ACCESS GATE</span>
              <span className={styles.gateCode}>AUTH // GOOGLE</span>
            </div>

            <button
              type="button"
              className={styles.googleBtn}
              onClick={signInWithGoogle}
              disabled={isSigningIn}
            >
              <span className={styles.googleBtnSheen} aria-hidden="true" />
              <GoogleMark />
              <span className={styles.googleBtnText}>
                {isSigningIn ? 'VERIFYING GOOGLE ACCOUNT...' : 'SIGN IN WITH GOOGLE'}
              </span>
            </button>

            {authError && (
              <p className={styles.errorBanner} role="alert">
                {authError}
              </p>
            )}

            <p className={styles.gateHint}>
              Sign in with Google to unlock Home, Tournaments, Zeno 2.0 &amp; Frame Studio.
            </p>
          </ChamferBox>
        </section>

        {/* Right: Precision Orbital Emblem + Official Zeno Mascot */}
        <section className={styles.visualCol} aria-hidden="true">
          <div className={styles.orbitalStage}>
            <svg
              viewBox="0 0 420 420"
              fill="none"
              className={styles.orbitalSvg}
            >
              {/* Outer slow precision arc */}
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

              {/* Inner counter-rotating ring */}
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

              {/* Cardinal hairline ticks */}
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

            {/* Official Zeno Mascot floating dock */}
            <div className={styles.zenoDock}>
              <ZenoHeadEmblem className={styles.zenoFace} />
              <div className={styles.zenoDockText}>
                <span className={styles.zenoDockLabel}>POWERED BY</span>
                <span className={styles.zenoDockTitle}>ZENO 2.0</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Bottom minimal footer rail */}
      <footer className={styles.footer}>
        <span>NOVA BLAZE · EST. PLATO</span>
        <span>SECURE OAUTH 2.0 ACCESS</span>
      </footer>
    </div>
  );
}
