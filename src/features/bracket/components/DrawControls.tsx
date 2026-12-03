import { useState } from 'react';
import type { DrawMode } from '../engine/types';
import { IconCopy, IconShuffle } from './BracketIcons';
import styles from './DrawControls.module.css';

interface DrawControlsProps {
  drawMode: DrawMode;
  drawSeedCode: string;
  started: boolean;
  lockedCount: number;
  onChangeMode: (mode: DrawMode) => void;
  onRedraw: (explicitCode?: string) => void;
  onCopyMatchups: () => void;
}

export function DrawControls({
  drawMode,
  drawSeedCode,
  started,
  lockedCount,
  onChangeMode,
  onRedraw,
  onCopyMatchups,
}: DrawControlsProps) {
  const [showExactInput, setShowExactInput] = useState(false);
  const [seedInput, setSeedInput] = useState(drawSeedCode);

  return (
    <div className={styles.wrap} aria-label="Random draw controls">
      <div className={styles.topRow}>
        <div className={styles.segmented} role="radiogroup" aria-label="Draw mode">
          {(
            [
              { id: 'random', label: 'Random' },
              { id: 'as_entered', label: 'As entered' },
              { id: 'manual', label: 'Manual' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={drawMode === opt.id}
              disabled={started}
              className={`${styles.segBtn} ${drawMode === opt.id ? styles.segActive : ''}`}
              onClick={() => onChangeMode(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className={styles.rightActions}>
          <button
            type="button"
            className={styles.redrawBtn}
            disabled={started}
            title={
              started
                ? 'Draw is locked after tournament starts. Reset scores to re-draw.'
                : 'Generate a fresh random draw (keeps locked players pinned)'
            }
            onClick={() => onRedraw()}
          >
            <IconShuffle size={13} />
            <span>Re-draw</span>
          </button>

          <button
            type="button"
            className={styles.copyBtn}
            onClick={onCopyMatchups}
          >
            <IconCopy size={13} />
            <span>Copy matchups</span>
          </button>
        </div>
      </div>

      <div className={styles.metaRow}>
        <span className={styles.codeBadge}>
          SEED CODE: <strong>{drawSeedCode}</strong>
        </span>
        {lockedCount > 0 && (
          <span className={styles.lockCount}>🔒 {lockedCount} pinned</span>
        )}
        {started ? (
          <span className={styles.frozenNote}>
            Draw frozen (tournament started)
          </span>
        ) : (
          <button
            type="button"
            className={styles.exactLink}
            onClick={() => {
              setSeedInput(drawSeedCode);
              setShowExactInput((s) => !s);
            }}
          >
            Redo exact draw
          </button>
        )}
      </div>

      {showExactInput && !started && (
        <form
          className={styles.exactRow}
          onSubmit={(e) => {
            e.preventDefault();
            if (seedInput.trim()) {
              onRedraw(seedInput.trim());
              setShowExactInput(false);
            }
          }}
        >
          <input
            type="text"
            value={seedInput}
            onChange={(e) => setSeedInput(e.target.value)}
            placeholder="DRAW-7F3K"
            aria-label="Draw seed code"
            className={styles.exactInput}
          />
          <button type="submit" className={styles.exactApplyBtn}>
            APPLY CODE
          </button>
        </form>
      )}
    </div>
  );
}
