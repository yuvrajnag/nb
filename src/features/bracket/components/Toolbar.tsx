import { useMemo, useState } from 'react';
import type { AnnouncementKind } from '../engine/announcements';
import type { DensityMode, Participant } from '../engine/types';
import {
  IconClose,
  IconExpand,
  IconRedo,
  IconTrophy,
  IconUndo,
} from './BracketIcons';
import { CopyMenu } from './CopyMenu';
import styles from './BracketCanvas.module.css';

interface ToolbarProps {
  scale: number;
  density: DensityMode;
  isFullscreen: boolean;
  isViewerMode: boolean;
  canUndo: boolean;
  canRedo: boolean;
  participants: Participant[];
  highlightedPlayerId: string | null;
  onToggleFullscreen: () => void;
  onFit: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onToggleDensity: () => void;
  onJumpToPlayer: (playerId: string) => void;
  onClearHighlight: () => void;
  onGoToFinal: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenCopy: (kind: AnnouncementKind) => void;
}

export function Toolbar({
  scale,
  density,
  isFullscreen,
  isViewerMode,
  canUndo,
  canRedo,
  participants,
  highlightedPlayerId,
  onToggleFullscreen,
  onFit,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onToggleDensity,
  onJumpToPlayer,
  onClearHighlight,
  onGoToFinal,
  onUndo,
  onRedo,
  onOpenCopy,
}: ToolbarProps) {
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return participants.slice(0, 12);
    return participants
      .filter((p) => p.name.toLowerCase().includes(q) || String(p.seed) === q)
      .slice(0, 12);
  }, [participants, query]);

  const zoomPct = Math.round(scale * 100);

  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Bracket controls">
      <div className={styles.toolbarGroup}>
        <button
          type="button"
          className={isFullscreen ? styles.exitFsBtn : styles.primaryToolBtn}
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Open full screen (F)'}
        >
          {isFullscreen ? (
            <>
              <IconClose size={12} />
              <span>Exit</span>
            </>
          ) : (
            <>
              <IconExpand size={12} />
              <span>Full screen</span>
            </>
          )}
        </button>

        <button
          type="button"
          className={styles.toolBtn}
          onClick={onFit}
          title="Fit whole bracket to screen"
        >
          Fit
        </button>

        <div className={styles.zoomCluster}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onZoomOut}
            aria-label="Zoom out"
            title="Zoom out (-)"
          >
            −
          </button>
          <button
            type="button"
            className={styles.zoomReadout}
            onClick={onResetZoom}
            title="Reset zoom to 100% (0)"
          >
            {zoomPct}%
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onZoomIn}
            aria-label="Zoom in"
            title="Zoom in (+)"
          >
            +
          </button>
        </div>

        {!isViewerMode && (
          <button
            type="button"
            className={`${styles.toolBtn} ${styles.hideOnPhone}`}
            onClick={onToggleDensity}
            title="Switch compact / comfortable card size"
          >
            {density === 'compact' ? 'Compact' : 'Comfort'}
          </button>
        )}
      </div>

      <div className={styles.toolbarGroup}>
        <div className={`${styles.searchWrap} ${styles.hideOnPhone}`}>
          <label htmlFor="nb-jump-player" className="sr-only">
            Jump to player
          </label>
          <input
            id="nb-jump-player"
            type="search"
            value={query}
            placeholder="Find player..."
            className={styles.searchInput}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => window.setTimeout(() => setSearchOpen(false), 160)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
          />
          {searchOpen && filtered.length > 0 && (
            <div className={styles.searchResults} role="listbox" aria-label="Matching players">
              {filtered.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="option"
                  aria-selected={highlightedPlayerId === p.id}
                  className={styles.searchResultItem}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onJumpToPlayer(p.id);
                    setQuery(p.name);
                    setSearchOpen(false);
                  }}
                >
                  <span className={styles.searchSeed}>#{p.seed}</span>
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {highlightedPlayerId && (
          <button
            type="button"
            className={styles.clearHlBtn}
            onClick={() => {
              setQuery('');
              onClearHighlight();
            }}
          >
            <span>Clear path</span>
            <IconClose size={11} />
          </button>
        )}

        <button
          type="button"
          className={styles.toolBtn}
          onClick={onGoToFinal}
          title="Center view on the Final match"
        >
          <IconTrophy size={12} />
          <span>Final</span>
        </button>

        {!isViewerMode && (
          <div className={`${styles.zoomCluster} ${styles.hideOnPhone}`}>
            <button
              type="button"
              className={styles.iconBtn}
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Undo"
              title="Undo (Ctrl+Z)"
            >
              <IconUndo size={13} />
            </button>
            <button
              type="button"
              className={styles.iconBtn}
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Redo"
              title="Redo (Ctrl+Shift+Z)"
            >
              <IconRedo size={13} />
            </button>
          </div>
        )}

        {isFullscreen && !isViewerMode && <CopyMenu onSelect={onOpenCopy} />}
      </div>
    </div>
  );
}
