import { useEffect, useState } from 'react';
import { soundEngine } from '../../utils/soundEngine';
import styles from './SoundToggle.module.css';

interface SoundToggleProps {
  compact?: boolean;
}

export function SoundToggle({ compact = false }: SoundToggleProps) {
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  useEffect(() => soundEngine.subscribe(setMuted), []);

  const handleToggle = () => {
    setMuted(soundEngine.toggleMute());
  };

  return (
    <button
      type="button"
      className={`${styles.btn} ${compact ? styles.compact : ''} ${!muted ? styles.active : ''}`}
      onClick={handleToggle}
      aria-pressed={!muted}
      aria-label={muted ? 'Enable UI sound effects' : 'Mute UI sound effects'}
      title={muted ? 'Sound FX: Off' : 'Sound FX: On'}
      data-no-global-click-sfx="true"
    >
      <span className={styles.inner}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={styles.icon}
          aria-hidden="true"
        >
          <path
            d="M4 9.5H8L13 5.5V18.5L8 14.5H4V9.5Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="miter"
          />
          {muted ? (
            <path
              d="M16.5 9.5L21 14M21 9.5L16.5 14"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="square"
            />
          ) : (
            <>
              <path
                d="M16.4 9.2C17.6 10.6 17.6 13.4 16.4 14.8"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="square"
              />
              <path
                d="M19.2 6.8C21.3 9.7 21.3 14.3 19.2 17.2"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="square"
              />
            </>
          )}
        </svg>
        {!compact && (
          <span className={styles.label}>{muted ? 'SFX OFF' : 'SFX'}</span>
        )}
      </span>
    </button>
  );
}
