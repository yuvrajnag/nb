import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ChamferBox } from './ChamferBox';
import { NovaBlazeCrest } from './Icons';
import styles from './RouteLoader.module.css';

/**
 * Slim electric-blue top progress bar that sweeps across the viewport on route changes.
 */
export function NavigationProgressBar() {
  const location = useLocation();
  const [phase, setPhase] = useState<'idle' | 'loading' | 'done'>('idle');

  useEffect(() => {
    setPhase('loading');
    const finishTimer = window.setTimeout(() => setPhase('done'), 220);
    const hideTimer = window.setTimeout(() => setPhase('idle'), 520);
    return () => {
      window.clearTimeout(finishTimer);
      window.clearTimeout(hideTimer);
    };
  }, [location.pathname]);

  if (phase === 'idle') return null;

  return (
    <div
      className={`${styles.topBar} ${phase === 'done' ? styles.topBarDone : ''}`}
      role="progressbar"
      aria-label="Page loading progress"
      aria-busy={phase === 'loading'}
    >
      <span className={styles.topBarFill} />
    </div>
  );
}

/**
 * Chamfered Nova Blaze loading screen shown during lazy route chunk hydration.
 */
export function RouteLoader() {
  return (
    <div className={styles.screen} role="status" aria-live="polite" aria-busy="true">
      <div className={styles.topBar}>
        <span className={styles.topBarIndeterminate} />
      </div>

      <ChamferBox
        className={styles.loaderCard}
        innerClassName={styles.loaderInner}
        accent="both-bevel"
      >
        <NovaBlazeCrest variant="metallic" className={styles.crest} />
        <div className={styles.label}>LOADING NOVA BLAZE</div>
        <div className={styles.barTrack} aria-hidden="true">
          <span className={styles.barPulse} />
        </div>
      </ChamferBox>
    </div>
  );
}
