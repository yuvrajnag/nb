import { memo } from 'react';
import { truncateDisplayName } from '../engine/parseParticipants';
import type { DensityMode, Match, MatchRect, Participant } from '../engine/types';
import { IconSwords } from './BracketIcons';
import styles from './BracketCanvas.module.css';

interface MatchCardProps {
  match: Match;
  rect: MatchRect;
  density: DensityMode;
  participantsById: Map<string, Participant>;
  highlightedPlayerId: string | null;
  isViewerMode: boolean;
  onSelectMatch: (match: Match) => void;
  onHighlightPlayer: (playerId: string | null) => void;
  onCopyMatch: (match: Match) => void;
}

function statusLabel(match: Match): string {
  switch (match.status) {
    case 'live':
      return 'LIVE';
    case 'ready':
      return 'READY';
    case 'done':
      return match.outcomeNote && match.outcomeNote !== 'normal'
        ? match.outcomeNote.toUpperCase()
        : 'DONE';
    case 'bye':
      return 'BYE';
    default:
      return 'WAIT';
  }
}

export const MatchCard = memo(function MatchCard({
  match,
  rect,
  density,
  participantsById,
  highlightedPlayerId,
  isViewerMode,
  onSelectMatch,
  onHighlightPlayer,
  onCopyMatch,
}: MatchCardProps) {
  const p1 = match.p1 ? participantsById.get(match.p1) ?? null : null;
  const p2 = match.p2 ? participantsById.get(match.p2) ?? null : null;
  const isCompact = density === 'compact';

  const isHighlighted =
    Boolean(highlightedPlayerId) &&
    (match.p1 === highlightedPlayerId || match.p2 === highlightedPlayerId);

  if (match.status === 'bye') {
    const advancer = p1 ?? p2;
    return (
      <div
        className={`${styles.byeCard} ${isHighlighted ? styles.cardHighlighted : ''}`}
        style={{
          left: rect.x,
          top: rect.y,
          width: rect.w,
          height: rect.h,
        }}
        role="treeitem"
        aria-label={`Match ${match.matchNumber}: ${advancer?.name ?? 'TBD'} advances by bye`}
      >
        <span className={styles.byeSeed}>{advancer ? `#${advancer.seed}` : '—'}</span>
        <span className={styles.byeName} title={advancer?.name ?? 'TBD'}>
          {advancer ? truncateDisplayName(advancer.name, isCompact ? 15 : 20) : 'BYE'}
        </span>
        <span className={styles.byePill}>BYE</span>
      </div>
    );
  }

  const p1Won = match.status === 'done' && match.winnerId === match.p1 && match.p1 !== null;
  const p2Won = match.status === 'done' && match.winnerId === match.p2 && match.p2 !== null;
  const p1Lost = match.status === 'done' && match.loserId === match.p1 && match.p1 !== null;
  const p2Lost = match.status === 'done' && match.loserId === match.p2 && match.p2 !== null;

  const canScore = !isViewerMode && Boolean(match.p1 && match.p2);
  const showScore =
    match.status === 'done' || match.status === 'live' || match.score1 > 0 || match.score2 > 0;

  const ariaSummary = `Match ${match.matchNumber}, ${p1?.name ?? 'TBD'} versus ${p2?.name ?? 'TBD'}, status ${statusLabel(match)}`;

  return (
    <div
      className={[
        styles.matchCardFrame,
        isCompact ? styles.matchCardCompact : '',
        match.status === 'ready' ? styles.cardReady : '',
        match.status === 'live' ? styles.cardLive : '',
        match.status === 'done' ? styles.cardDone : '',
        isHighlighted ? styles.cardHighlighted : '',
        canScore ? styles.cardInteractive : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
      }}
      role="treeitem"
      tabIndex={0}
      aria-label={ariaSummary}
      onClick={() => onSelectMatch(match)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectMatch(match);
        }
      }}
    >
      <div className={styles.matchCardInner}>
        <div className={styles.cardMeta}>
          <span className={styles.matchNum}>
            M{match.matchNumber}
            {match.bestOf > 1 ? ` · BO${match.bestOf}` : ''}
          </span>
          <div className={styles.cardMetaRight}>
            <span
              className={`${styles.statusChip} ${styles[`status_${match.status}`] ?? ''}`}
            >
              {statusLabel(match)}
            </span>
            {match.p1 && match.p2 && (
              <button
                type="button"
                className={styles.copyIconBtn}
                title="Copy match ping"
                aria-label={`Copy match ${match.matchNumber} ping`}
                onClick={(e) => {
                  e.stopPropagation();
                  onCopyMatch(match);
                }}
              >
                <IconSwords size={11} />
              </button>
            )}
          </div>
        </div>

        <div className={styles.slots}>
          <div
            className={[
              styles.slotRow,
              p1Won ? styles.slotWinner : '',
              p1Lost ? styles.slotLoser : '',
              highlightedPlayerId && match.p1 === highlightedPlayerId
                ? styles.slotHighlighted
                : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <button
              type="button"
              className={styles.seedBtn}
              disabled={!p1}
              title={p1 ? `Highlight ${p1.name}'s path` : 'Waiting for player'}
              aria-label={p1 ? `Highlight ${p1.name} path` : 'TBD slot'}
              onClick={(e) => {
                e.stopPropagation();
                if (!p1) return;
                onHighlightPlayer(highlightedPlayerId === p1.id ? null : p1.id);
              }}
            >
              {p1 ? p1.seed : '—'}
            </button>
            <span
              className={`${styles.playerName} ${!p1 ? styles.tbdName : ''}`}
              title={p1?.name ?? 'TBD'}
            >
              {p1 ? truncateDisplayName(p1.name, isCompact ? 16 : 21) : 'TBD'}
            </span>
            <span className={styles.scoreCell}>
              {showScore ? match.score1 : ''}
            </span>
          </div>

          <div
            className={[
              styles.slotRow,
              p2Won ? styles.slotWinner : '',
              p2Lost ? styles.slotLoser : '',
              highlightedPlayerId && match.p2 === highlightedPlayerId
                ? styles.slotHighlighted
                : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <button
              type="button"
              className={styles.seedBtn}
              disabled={!p2}
              title={p2 ? `Highlight ${p2.name}'s path` : 'Waiting for player'}
              aria-label={p2 ? `Highlight ${p2.name} path` : 'TBD slot'}
              onClick={(e) => {
                e.stopPropagation();
                if (!p2) return;
                onHighlightPlayer(highlightedPlayerId === p2.id ? null : p2.id);
              }}
            >
              {p2 ? p2.seed : '—'}
            </button>
            <span
              className={`${styles.playerName} ${!p2 ? styles.tbdName : ''}`}
              title={p2?.name ?? 'TBD'}
            >
              {p2 ? truncateDisplayName(p2.name, isCompact ? 16 : 21) : 'TBD'}
            </span>
            <span className={styles.scoreCell}>
              {showScore ? match.score2 : ''}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});
