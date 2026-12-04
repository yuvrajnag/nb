import { useState } from 'react';
import styles from './ShareMenu.module.css';

const TOUR_KEY = 'nova.bracket.tour.v1';

export function CoachMarks() {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(TOUR_KEY) === '1';
    } catch {
      return true;
    }
  });

  if (dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(TOUR_KEY, '1');
    } catch {
      // ignore
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10,
        padding: '10px 14px',
        background: 'rgba(180, 124, 255, 0.08)',
        border: '1px solid var(--line)',
        borderLeft: '3px solid var(--green)',
      }}
      role="region"
      aria-label="Quick 3-step guide"
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px 18px',
          fontFamily: 'var(--font-body)',
          fontSize: 14,
          fontWeight: 600,
          color: 'var(--ink)',
        }}
      >
        <span>
          <strong style={{ color: 'var(--green)' }}>1.</strong> Paste up to 100 names
        </span>
        <span>
          <strong style={{ color: 'var(--green)' }}>2.</strong> Tap winners to advance
        </span>
        <span>
          <strong style={{ color: 'var(--green)' }}>3.</strong> Copy &amp; share to Plato / Discord
        </span>
      </div>
      <button
        type="button"
        className={styles.closeBtn}
        style={{ minHeight: 30, padding: '0 10px', fontSize: 11 }}
        onClick={dismiss}
      >
        Got it
      </button>
    </div>
  );
}
