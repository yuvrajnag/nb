import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ScoreMatchPayload } from '../engine/advance';
import type {
  Match,
  MatchOutcomeNote,
  Participant,
  ScoringMode,
} from '../engine/types';
import {
  IconBolt,
  IconClose,
  IconDot,
  IconHash,
  IconSwap,
  IconSwords,
} from './BracketIcons';
import styles from './PhoneBracket.module.css';

interface ScoreSheetProps {
  match: Match;
  p1: Participant | null;
  p2: Participant | null;
  scoringMode: ScoringMode;
  isViewerMode: boolean;
  affectedDownstream: number;
  onChangeScoringMode: (mode: ScoringMode) => void;
  onScore: (matchId: string, payload: ScoreMatchPayload) => void;
  onClear: (matchId: string) => void;
  onToggleLive: (matchId: string) => void;
  onSwapSides: (matchId: string) => void;
  onCopyMatch: (matchId: string) => void;
  onClose: () => void;
}

export function ScoreSheet({
  match,
  p1,
  p2,
  scoringMode,
  isViewerMode,
  affectedDownstream,
  onChangeScoringMode,
  onScore,
  onClear,
  onToggleLive,
  onSwapSides,
  onCopyMatch,
  onClose,
}: ScoreSheetProps) {
  const defaultWinScore = Math.max(1, Math.ceil(match.bestOf / 2));
  const [score1, setScore1] = useState(match.score1);
  const [score2, setScore2] = useState(match.score2);
  const [outcomeNote, setOutcomeNote] = useState<MatchOutcomeNote>(
    match.outcomeNote ?? 'normal',
  );
  const [pendingAction, setPendingAction] = useState<
    | { type: 'score'; payload: ScoreMatchPayload }
    | { type: 'clear' }
    | null
  >(null);

  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    setScore1(match.score1);
    setScore2(match.score2);
    setOutcomeNote(match.outcomeNote ?? 'normal');
    setPendingAction(null);
  }, [match.id, match.score1, match.score2, match.outcomeNote]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const canScore = !isViewerMode && Boolean(p1 && p2);

  const commitScore = (payload: ScoreMatchPayload) => {
    // Only warn when changing an already-decided match whose winner advanced downstream
    const changingWinner =
      match.status === 'done' &&
      match.winnerId !== null &&
      match.winnerId !== payload.winnerId &&
      affectedDownstream > 0;

    if (changingWinner) {
      setPendingAction({ type: 'score', payload });
      return;
    }
    onScore(match.id, payload);
    onClose();
  };

  const handleQuickWin = (winnerId: string) => {
    if (!canScore || !p1 || !p2) return;
    const s1 = winnerId === p1.id ? defaultWinScore : 0;
    const s2 = winnerId === p2.id ? defaultWinScore : 0;
    commitScore({
      winnerId,
      score1: s1,
      score2: s2,
      outcomeNote,
    });
  };

  const handleConfirmScores = () => {
    if (!canScore || !p1 || !p2) return;
    if (score1 === score2) return;
    const winnerId = score1 > score2 ? p1.id : p2.id;
    commitScore({
      winnerId,
      score1,
      score2,
      outcomeNote,
    });
  };

  const handleRequestClear = () => {
    if (affectedDownstream > 0) {
      setPendingAction({ type: 'clear' });
      return;
    }
    onClear(match.id);
    onClose();
  };

  const executePending = () => {
    if (!pendingAction) return;
    if (pendingAction.type === 'clear') {
      onClear(match.id);
    } else {
      onScore(match.id, pendingAction.payload);
    }
    setPendingAction(null);
    onClose();
  };

  const content = (
    <div className={styles.sheetBackdrop} role="presentation" onClick={onClose}>
      <div
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label={`Score match ${match.matchNumber}`}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => {
          touchStartYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchEnd={(e) => {
          const startY = touchStartYRef.current;
          const endY = e.changedTouches[0]?.clientY ?? null;
          if (startY !== null && endY !== null && endY - startY > 75) {
            onClose();
          }
          touchStartYRef.current = null;
        }}
      >
        <div className={styles.dragHandle} aria-hidden="true" />

        <div className={styles.sheetHeader}>
          <div>
            <span className={styles.sheetEyebrow}>
              MATCH #{match.matchNumber}
              {match.bestOf > 1 ? ` · BEST OF ${match.bestOf}` : ''}
            </span>
            <h3 className={styles.sheetTitle}>
              {canScore ? 'Tap the Winner' : 'Match Details'}
            </h3>
          </div>
          <button
            type="button"
            className={styles.sheetCloseBtn}
            aria-label="Close score sheet"
            onClick={onClose}
          >
            <IconClose size={14} />
          </button>
        </div>

        {/* Mode toggle: Quick 1-tap vs Enter Score */}
        {canScore && (
          <div className={styles.modeToggle} role="radiogroup" aria-label="Scoring mode">
            <button
              type="button"
              role="radio"
              aria-checked={scoringMode === 'quick'}
              className={`${styles.modeBtn} ${
                scoringMode === 'quick' ? styles.modeBtnActive : ''
              }`}
              onClick={() => onChangeScoringMode('quick')}
            >
              <IconBolt size={12} />
              <span>Quick Win (1 tap)</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={scoringMode === 'scores'}
              className={`${styles.modeBtn} ${
                scoringMode === 'scores' ? styles.modeBtnActive : ''
              }`}
              onClick={() => onChangeScoringMode('scores')}
            >
              <IconHash size={12} />
              <span>Enter Score</span>
            </button>
          </div>
        )}

        {/* Cascade warning banner (only when needed) */}
        {pendingAction && (
          <div className={styles.cascadeWarn} role="alert">
            <span>
              This will reset <strong>{affectedDownstream}</strong> later match
              {affectedDownstream === 1 ? '' : 'es'}. Continue?
            </span>
            <div className={styles.cascadeBtns}>
              <button
                type="button"
                className={styles.cascadeConfirm}
                onClick={executePending}
              >
                Continue
              </button>
              <button
                type="button"
                className={styles.cascadeCancel}
                onClick={() => setPendingAction(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {!p1 || !p2 ? (
          <div className={styles.waitingBox}>
            Waiting for both players to advance before scoring this match.
          </div>
        ) : scoringMode === 'quick' ? (
          <div className={styles.quickWinStack}>
            <button
              type="button"
              disabled={!canScore}
              className={`${styles.bigWinBtn} ${
                match.winnerId === p1.id ? styles.bigWinSelected : ''
              }`}
              onClick={() => handleQuickWin(p1.id)}
            >
              <span className={styles.bigSeed}>#{p1.seed}</span>
              <span className={styles.bigName}>{p1.name}</span>
              <span className={styles.bigTag}>
                {match.winnerId === p1.id ? 'WINNER ✓' : 'WINS →'}
              </span>
            </button>

            <button
              type="button"
              disabled={!canScore}
              className={`${styles.bigWinBtn} ${
                match.winnerId === p2.id ? styles.bigWinSelected : ''
              }`}
              onClick={() => handleQuickWin(p2.id)}
            >
              <span className={styles.bigSeed}>#{p2.seed}</span>
              <span className={styles.bigName}>{p2.name}</span>
              <span className={styles.bigTag}>
                {match.winnerId === p2.id ? 'WINNER ✓' : 'WINS →'}
              </span>
            </button>
          </div>
        ) : (
          <div className={styles.stepperStack}>
            <div className={styles.scoreRow}>
              <span className={styles.scorePlayerName}>
                #{p1.seed} {p1.name}
              </span>
              <div className={styles.stepperControls}>
                <button
                  type="button"
                  className={styles.stepNumBtn}
                  aria-label={`Decrease ${p1.name} score`}
                  onClick={() => setScore1((s) => Math.max(0, s - 1))}
                >
                  −
                </button>
                <span className={styles.scoreValue}>{score1}</span>
                <button
                  type="button"
                  className={styles.stepNumBtn}
                  aria-label={`Increase ${p1.name} score`}
                  onClick={() => setScore1((s) => s + 1)}
                >
                  +
                </button>
              </div>
            </div>

            <div className={styles.scoreRow}>
              <span className={styles.scorePlayerName}>
                #{p2.seed} {p2.name}
              </span>
              <div className={styles.stepperControls}>
                <button
                  type="button"
                  className={styles.stepNumBtn}
                  aria-label={`Decrease ${p2.name} score`}
                  onClick={() => setScore2((s) => Math.max(0, s - 1))}
                >
                  −
                </button>
                <span className={styles.scoreValue}>{score2}</span>
                <button
                  type="button"
                  className={styles.stepNumBtn}
                  aria-label={`Increase ${p2.name} score`}
                  onClick={() => setScore2((s) => s + 1)}
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              className={styles.confirmScoreBtn}
              disabled={score1 === score2}
              onClick={handleConfirmScores}
            >
              {score1 === score2
                ? 'Scores cannot be tied'
                : `Confirm Winner: ${score1 > score2 ? p1.name : p2.name}`}
            </button>
          </div>
        )}

        {/* Outcome note pills & match utilities */}
        {canScore && (
          <div className={styles.sheetExtras}>
            <div className={styles.noteRow}>
              {(
                [
                  { id: 'normal', label: 'Normal' },
                  { id: 'forfeit', label: 'Forfeit' },
                  { id: 'walkover', label: 'Walkover' },
                  { id: 'dq', label: 'DQ' },
                ] as const
              ).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className={`${styles.notePill} ${
                    outcomeNote === n.id ? styles.notePillActive : ''
                  }`}
                  onClick={() => setOutcomeNote(n.id)}
                >
                  {n.label}
                </button>
              ))}
            </div>

            <div className={styles.utilRow}>
              <button
                type="button"
                className={styles.utilBtn}
                onClick={() => onToggleLive(match.id)}
              >
                <IconDot size={11} filled={match.status === 'live'} />
                <span>{match.status === 'live' ? 'Live On' : 'Mark Live'}</span>
              </button>
              <button
                type="button"
                className={styles.utilBtn}
                onClick={() => onSwapSides(match.id)}
              >
                <IconSwap size={12} />
                <span>Swap</span>
              </button>
              <button
                type="button"
                className={styles.utilBtn}
                onClick={() => onCopyMatch(match.id)}
              >
                <IconSwords size={12} />
                <span>Copy Ping</span>
              </button>
              {match.status === 'done' && (
                <button
                  type="button"
                  className={styles.clearBtn}
                  onClick={handleRequestClear}
                >
                  Clear Result
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}
