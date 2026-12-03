import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import type { AnnouncementKind, AnnouncementOptions } from '../engine/announcements';
import { layoutBracket } from '../engine/layout';
import { truncateDisplayName } from '../engine/parseParticipants';
import type { DensityMode, Match, MatchLane, TournamentState } from '../engine/types';
import { useFullscreen } from '../hooks/useFullscreen';
import { usePanZoom } from '../hooks/usePanZoom';
import { IconCopy, IconTrophy } from './BracketIcons';
import { Connectors } from './Connectors';
import { MatchCard } from './MatchCard';
import { MiniMap } from './MiniMap';
import { Toolbar } from './Toolbar';
import styles from './BracketCanvas.module.css';

interface BracketCanvasProps {
  state: TournamentState;
  isViewerMode: boolean;
  canUndo: boolean;
  canRedo: boolean;
  autoFullscreenSignal?: number;
  onSelectMatch: (match: Match) => void;
  onToggleDensity: (density: DensityMode) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenCopy: (kind: AnnouncementKind, options?: AnnouncementOptions) => void;
}

export function BracketCanvas({
  state,
  isViewerMode,
  canUndo,
  canRedo,
  autoFullscreenSignal,
  onSelectMatch,
  onToggleDensity,
  onUndo,
  onRedo,
  onOpenCopy,
}: BracketCanvasProps) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [viewportSize, setViewportSize] = useState({ width: 960, height: 560 });
  const [highlightedPlayerId, setHighlightedPlayerId] = useState<string | null>(null);

  const { isFullscreen, enterFullscreen, toggleFullscreen } = useFullscreen(shellRef);
  const {
    view,
    isDragging,
    recentlyDragged,
    fitToContent,
    zoomBy,
    resetZoom,
    panBy,
    centerOnPoint,
    handlers,
  } = usePanZoom(viewportRef, stageRef);

  const layout = useMemo(
    () => layoutBracket(state, state.settings.density),
    [state],
  );

  const participantsById = useMemo(
    () => new Map(state.participants.map((p) => [p.id, p])),
    [state.participants],
  );

  const matchesById = useMemo(
    () => new Map(state.matches.map((m) => [m.id, m])),
    [state.matches],
  );

  // Allow external trigger (e.g. "See full bracket" on phone) to enter fullscreen directly
  const prevSignalRef = useRef<number>(0);
  useEffect(() => {
    if (
      autoFullscreenSignal !== undefined &&
      autoFullscreenSignal > 0 &&
      autoFullscreenSignal !== prevSignalRef.current
    ) {
      prevSignalRef.current = autoFullscreenSignal;
      void enterFullscreen();
    }
  }, [autoFullscreenSignal, enterFullscreen]);

  // Measure viewport via ResizeObserver
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const measure = () => {
      const r = vp.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setViewportSize({ width: r.width, height: r.height });
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(vp);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [isFullscreen]);

  // Smart default fit when tournament, layout dimensions, density, or fullscreen changes
  const handleFit = useCallback(() => {
    const minScale = state.participants.length > 24 ? 0.25 : 0.45;
    fitToContent(layout.width, layout.height, minScale);
  }, [fitToContent, layout.width, layout.height, state.participants.length]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      handleFit();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [handleFit, isFullscreen, state.id, state.settings.density]);

  // Keyboard shortcuts when canvas or fullscreen is active
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoomBy(1.18);
      } else if (e.key === '-') {
        e.preventDefault();
        zoomBy(0.84);
      } else if (e.key === '0') {
        e.preventDefault();
        handleFit();
      } else if (isFullscreen) {
        if (e.key === 'ArrowLeft') panBy(120, 0);
        else if (e.key === 'ArrowRight') panBy(-120, 0);
        else if (e.key === 'ArrowUp') panBy(0, 120);
        else if (e.key === 'ArrowDown') panBy(0, -120);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleFullscreen, zoomBy, handleFit, isFullscreen, panBy]);

  // Jump to player's latest match
  const handleJumpToPlayer = useCallback(
    (playerId: string) => {
      setHighlightedPlayerId(playerId);
      const relevant = state.matches
        .filter((m) => m.p1 === playerId || m.p2 === playerId)
        .sort((a, b) => b.round - a.round);
      const targetMatch = relevant[0];
      if (!targetMatch) return;
      const rect = layout.rectById[targetMatch.id];
      if (rect) {
        centerOnPoint(rect.x + rect.w / 2, rect.y + rect.h / 2, 0.95);
      }
    },
    [state.matches, layout.rectById, centerOnPoint],
  );

  // Jump to Final / Champion
  const handleGoToFinal = useCallback(() => {
    if (layout.championNode) {
      centerOnPoint(
        layout.championNode.x - 80,
        layout.championNode.y + layout.championNode.h / 2,
        0.95,
      );
      return;
    }
    const lastRect = layout.rects[layout.rects.length - 1];
    if (lastRect) {
      centerOnPoint(lastRect.x + lastRect.w / 2, lastRect.y + lastRect.h / 2, 0.95);
    }
  }, [layout, centerOnPoint]);

  // Challonge-style quick jump to any round column (great on mobile!)
  const handleJumpToRound = useCallback(
    (lane: MatchLane, round: number) => {
      const roundRects = layout.rects.filter(
        (r) => r.lane === lane && r.round === round,
      );
      if (roundRects.length === 0) return;
      const first = roundRects[0];
      const midY =
        roundRects.length <= 4
          ? (roundRects[0].y +
              roundRects[roundRects.length - 1].y +
              roundRects[roundRects.length - 1].h) /
            2
          : first.y + first.h * 1.6;
      centerOnPoint(first.x + first.w / 2, midY, viewportSize.width < 600 ? 0.92 : 0.96);
    },
    [layout.rects, centerOnPoint, viewportSize.width],
  );

  // Viewport windowing: only render match cards within visible bounds + 380px margin
  const visibleRects = useMemo(() => {
    if (layout.rects.length <= 36) return layout.rects;
    const margin = 380 / Math.max(0.25, view.scale);
    const minX = -view.x / view.scale - margin;
    const maxX = (-view.x + viewportSize.width) / view.scale + margin;
    const minY = -view.y / view.scale - margin;
    const maxY = (-view.y + viewportSize.height) / view.scale + margin;
    return layout.rects.filter(
      (r) => r.x + r.w >= minX && r.x <= maxX && r.y + r.h >= minY && r.y <= maxY,
    );
  }, [layout.rects, view.x, view.y, view.scale, viewportSize]);

  const championParticipant = layout.championNode?.championId
    ? participantsById.get(layout.championNode.championId) ?? null
    : null;

  const handleCardSelect = useCallback(
    (m: Match) => {
      if (recentlyDragged()) return;
      onSelectMatch(m);
    },
    [recentlyDragged, onSelectMatch],
  );

  const handleCopyMatch = useCallback(
    (m: Match) => {
      onOpenCopy('single_match', { matchId: m.id });
    },
    [onOpenCopy],
  );

  const handleCopyRound = useCallback(
    (lane: MatchLane, round: number) => {
      onOpenCopy('round_matchups', { lane, round });
    },
    [onOpenCopy],
  );

  const showZoomHint = state.participants.length > 16 && view.scale < 0.58;

  const shell = (
    <div
      ref={shellRef}
      className={`${styles.canvasShell} ${isFullscreen ? styles.fullscreenShell : ''}`}
      data-testid="bracket-canvas-shell"
    >
      <Toolbar
        scale={view.scale}
        density={state.settings.density}
        isFullscreen={isFullscreen}
        isViewerMode={isViewerMode}
        canUndo={canUndo}
        canRedo={canRedo}
        participants={state.participants}
        highlightedPlayerId={highlightedPlayerId}
        onToggleFullscreen={toggleFullscreen}
        onFit={handleFit}
        onZoomIn={() => zoomBy(1.2)}
        onZoomOut={() => zoomBy(0.82)}
        onResetZoom={resetZoom}
        onToggleDensity={() =>
          onToggleDensity(
            state.settings.density === 'compact' ? 'comfortable' : 'compact',
          )
        }
        onJumpToPlayer={handleJumpToPlayer}
        onClearHighlight={() => setHighlightedPlayerId(null)}
        onGoToFinal={handleGoToFinal}
        onUndo={onUndo}
        onRedo={onRedo}
        onOpenCopy={(kind) => onOpenCopy(kind)}
      />

      {/* Challonge-style Round Jump Strip */}
      {layout.roundHeaders.length > 1 && (
        <div className={styles.roundJumpBar} role="navigation" aria-label="Jump to round">
          {layout.roundHeaders.map((rh) => (
            <button
              key={`jump-${rh.key}`}
              type="button"
              className={styles.roundJumpPill}
              onClick={() => handleJumpToRound(rh.lane, rh.round)}
            >
              <span>{rh.label}</span>
              <span className={styles.roundJumpCount}>
                {rh.done}/{rh.total}
              </span>
            </button>
          ))}
        </div>
      )}

      <div
        ref={viewportRef}
        className={`${styles.viewport} ${isDragging ? styles.viewportDragging : ''}`}
        role="tree"
        aria-label={`${state.name} tournament bracket`}
        {...handlers}
      >
        <div
          ref={stageRef}
          className={styles.stage}
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate3d(${view.x}px, ${view.y}px, 0) scale3d(${view.scale}, ${view.scale}, 1)`,
          }}
        >
          {/* SVG elbow connectors */}
          <Connectors
            width={layout.width}
            height={layout.height}
            connectors={layout.connectors}
            championNode={layout.championNode}
            highlightedPlayerId={highlightedPlayerId}
          />

          {/* Lane headers (Winners / Losers / Grand Final / 3rd Place) */}
          {layout.laneHeaders.map((lh) => (
            <div
              key={`${lh.lane}-${lh.y}`}
              className={styles.laneHeader}
              style={{ left: lh.x, top: lh.y }}
            >
              {lh.label}
            </div>
          ))}

          {/* Round column headers with one-tap copy */}
          {layout.roundHeaders.map((rh) => (
            <div
              key={rh.key}
              className={styles.roundHeader}
              style={{ left: rh.x, top: rh.y, width: rh.w }}
            >
              <span className={styles.roundTitle}>{rh.label}</span>
              <div className={styles.roundHeaderRight}>
                <span className={styles.roundCount}>
                  {rh.done}/{rh.total}
                </span>
                <button
                  type="button"
                  className={styles.roundCopyBtn}
                  title={`Copy ${rh.label} matchups`}
                  aria-label={`Copy ${rh.label} matchups`}
                  onClick={() => handleCopyRound(rh.lane, rh.round)}
                >
                  <IconCopy size={12} />
                </button>
              </div>
            </div>
          ))}

          {/* Windowed match cards */}
          {visibleRects.map((rect) => {
            const match = matchesById.get(rect.matchId);
            if (!match) return null;
            return (
              <MatchCard
                key={match.id}
                match={match}
                rect={rect}
                density={state.settings.density}
                participantsById={participantsById}
                highlightedPlayerId={highlightedPlayerId}
                isViewerMode={isViewerMode}
                onSelectMatch={handleCardSelect}
                onHighlightPlayer={setHighlightedPlayerId}
                onCopyMatch={handleCopyMatch}
              />
            );
          })}

          {/* Champion Trophy Node (double-chamfer sci-fi frame) */}
          {layout.championNode && (
            <div
              className={`${styles.championFrame} ${
                championParticipant ? styles.championFilled : ''
              }`}
              style={{
                left: layout.championNode.x,
                top: layout.championNode.y,
                width: layout.championNode.w,
                height: layout.championNode.h,
              }}
              role="status"
              aria-label={
                championParticipant
                  ? `Tournament Champion: ${championParticipant.name}`
                  : 'Tournament Champion: undecided'
              }
            >
              <div className={styles.championInner}>
                <span className={styles.champLabel}>
                  <IconTrophy size={11} /> CHAMPION
                </span>
                <span className={styles.champName}>
                  {championParticipant
                    ? truncateDisplayName(championParticipant.name, 20)
                    : 'TBD'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Helpful overview zoom hint for >16 player brackets */}
        {showZoomHint && (
          <div className={styles.zoomHint} role="note">
            Overview · Pinch, Ctrl+Scroll, or tap <strong>+</strong> to zoom in
          </div>
        )}

        {/* MiniMap (desktop & fullscreen) */}
        {layout.rects.length > 0 && (
          <div className={`${styles.miniMapWrap} ${isFullscreen ? styles.miniMapShowFs : ''}`}>
            <MiniMap
              layout={layout}
              matchesById={matchesById}
              view={view}
              viewportSize={viewportSize}
              onNavigateToPoint={(cx, cy) => centerOnPoint(cx, cy, view.scale)}
            />
          </div>
        )}
      </div>
    </div>
  );

  if (isFullscreen && typeof document !== 'undefined') {
    return createPortal(shell, document.body);
  }
  return shell;
}
