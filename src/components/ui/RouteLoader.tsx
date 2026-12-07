import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { NovaBlazeCrest } from './Icons';
import styles from './RouteLoader.module.css';

/**
 * Unified laser route-transition bar positioned directly on the ScrollProgressBar rail
 * so it NEVER overlays page content or header buttons on mobile or desktop.
 */
export function NavigationProgressBar() {
  const location = useLocation();
  const isDesktop = useIsDesktop();
  const [phase, setPhase] = useState<'idle' | 'loading' | 'done'>('idle');

  useEffect(() => {
    setPhase('loading');
    const finishTimer = window.setTimeout(() => setPhase('done'), 260);
    const hideTimer = window.setTimeout(() => setPhase('idle'), 520);
    return () => {
      window.clearTimeout(finishTimer);
      window.clearTimeout(hideTimer);
    };
  }, [location.pathname]);

  if (phase === 'idle') return null;

  return (
    <div
      className={`${styles.topBar} ${isDesktop ? styles.topBarDesktop : styles.topBarPhone} ${phase === 'done' ? styles.topBarDone : ''}`}
      role="progressbar"
      aria-label="Page loading progress"
      aria-busy={phase === 'loading'}
    >
      <span className={styles.topBarFill} />
    </div>
  );
}

/**
 * Cinematic sci-fi Nova Blaze orbital loading screen for lazy route chunks & session boot.
 */
export function RouteLoader() {
  return (
    <div className={styles.screen} role="status" aria-live="polite" aria-busy="true">
      <div className={styles.loaderOrb}>
        <div className={styles.ringOuter} aria-hidden="true" />
        <div className={styles.ringInner} aria-hidden="true" />
        <NovaBlazeCrest variant="metallic" className={styles.crest} />
      </div>

      <div className={styles.loaderMeta}>
        <span className={styles.loaderLabel}>SYNCING ARENA</span>
        <div className={styles.barTrack} aria-hidden="true">
          <span className={styles.barPulse} />
        </div>
      </div>
      <span className="sr-only">Loading Nova Blaze</span>
    </div>
  );
}
