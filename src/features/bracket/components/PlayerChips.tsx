import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import { truncateDisplayName } from '../engine/parseParticipants';
import type { DrawMode, Participant } from '../engine/types';
import { IconClose, IconLock, IconUnlock } from './BracketIcons';
import styles from './PlayerInput.module.css';

interface PlayerChipsProps {
  participants: Participant[];
  overLimit: Participant[];
  drawMode: DrawMode;
  disabled?: boolean;
  onRemove: (id: string) => void;
  onRename: (id: string, newName: string) => void;
  onToggleLock: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onSwap: (idA: string, idB: string) => void;
}

export function PlayerChips({
  participants,
  overLimit,
  drawMode,
  disabled = false,
  onRemove,
  onRename,
  onToggleLock,
  onReorder,
  onSwap,
}: PlayerChipsProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [swapSourceId, setSwapSourceId] = useState<string | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);

  const commitRename = () => {
    if (editingId && editDraft.trim()) {
      onRename(editingId, editDraft.trim());
    }
    setEditingId(null);
    setEditDraft('');
  };

  const handleChipTap = (p: Participant) => {
    if (disabled) return;
    if (drawMode === 'manual') {
      if (!swapSourceId) {
        setSwapSourceId(p.id);
      } else if (swapSourceId === p.id) {
        setSwapSourceId(null);
      } else {
        onSwap(swapSourceId, p.id);
        setSwapSourceId(null);
      }
      return;
    }
    setEditingId(p.id);
    setEditDraft(p.name);
  };

  const handleDragStart = (idx: number, e: ReactPointerEvent<HTMLLIElement>) => {
    if (disabled || e.pointerType !== 'mouse') return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input')) return;
    setDraggingIdx(idx);
  };

  const handleDragEnter = (targetIdx: number) => {
    if (draggingIdx === null || draggingIdx === targetIdx || disabled) return;
    onReorder(draggingIdx, targetIdx);
    setDraggingIdx(targetIdx);
  };

  const handleDragEnd = () => {
    setDraggingIdx(null);
  };

  if (participants.length === 0 && overLimit.length === 0) {
    return (
      <div className={styles.emptyChips}>
        No players yet. Paste names above or tap <strong>Add 8 demo players</strong>.
      </div>
    );
  }

  return (
    <div onPointerUp={handleDragEnd} onPointerLeave={handleDragEnd}>
      {drawMode === 'manual' && !disabled && (
        <div className={styles.swapHint}>
          {swapSourceId
            ? 'Now tap a second player to swap their seeds (or tap again to cancel).'
            : 'Manual mode: tap two players to swap seeds, drag on desktop, or use ↑ / ↓.'}
        </div>
      )}

      <ul className={styles.chipsGrid} aria-label="Parsed participants list">
        {participants.map((p, idx) => {
          const isSwapSource = swapSourceId === p.id;
          const isEditing = editingId === p.id;
          return (
            <li
              key={p.id}
              className={`${styles.chip} ${p.isDuplicate ? styles.chipDuplicate : ''} ${
                p.locked ? styles.chipLocked : ''
              } ${isSwapSource ? styles.chipSwapSelected : ''} ${
                draggingIdx === idx ? styles.chipDragging : ''
              }`}
              title={p.name}
              onPointerDown={(e) => handleDragStart(idx, e)}
              onPointerEnter={() => handleDragEnter(idx)}
            >
              <span className={styles.seedBadge}>#{p.seed}</span>

              {isEditing ? (
                <input
                  type="text"
                  value={editDraft}
                  autoFocus
                  aria-label={`Rename ${p.name}`}
                  className={styles.inlineEditInput}
                  onChange={(e) => setEditDraft(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename();
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                />
              ) : (
                <button
                  type="button"
                  className={styles.chipNameBtn}
                  disabled={disabled}
                  onClick={() => handleChipTap(p)}
                >
                  <span className={styles.chipName}>
                    {truncateDisplayName(p.name)}
                  </span>
                  {p.groupTag && (
                    <span className={styles.groupBadge}>{p.groupTag}</span>
                  )}
                </button>
              )}

              {!disabled && (
                <div className={styles.chipActions}>
                  <button
                    type="button"
                    className={`${styles.chipIconBtn} ${p.locked ? styles.lockActive : ''}`}
                    aria-label={p.locked ? `Unlock ${p.name}` : `Lock ${p.name} seed`}
                    aria-pressed={Boolean(p.locked)}
                    title={p.locked ? 'Pinned during Re-draw' : 'Pin seed during Re-draw'}
                    onClick={() => onToggleLock(p.id)}
                  >
                    {p.locked ? <IconLock size={12} /> : <IconUnlock size={12} />}
                  </button>
                  <button
                    type="button"
                    className={styles.chipIconBtn}
                    disabled={idx === 0}
                    aria-label={`Move ${p.name} up`}
                    onClick={() => onReorder(idx, idx - 1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={styles.chipIconBtn}
                    disabled={idx === participants.length - 1}
                    aria-label={`Move ${p.name} down`}
                    onClick={() => onReorder(idx, idx + 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={styles.chipRemoveBtn}
                    aria-label={`Remove ${p.name}`}
                    onClick={() => onRemove(p.id)}
                  >
                    <IconClose size={11} />
                  </button>
                </div>
              )}
            </li>
          );
        })}

        {overLimit.slice(0, 12).map((p) => (
          <li
            key={p.id}
            className={`${styles.chip} ${styles.chipOverLimit}`}
            title={`${p.name} (over 100-player limit)`}
          >
            <span className={styles.seedBadge}>#{p.seed}</span>
            <span className={styles.chipName}>{truncateDisplayName(p.name)}</span>
            <span className={styles.overTag}>OVER</span>
          </li>
        ))}
        {overLimit.length > 12 && (
          <li className={`${styles.chip} ${styles.chipOverLimit}`}>
            +{overLimit.length - 12} more over limit
          </li>
        )}
      </ul>
    </div>
  );
}
