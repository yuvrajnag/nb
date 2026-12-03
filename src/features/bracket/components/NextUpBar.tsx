import { truncateDisplayName } from '../engine/parseParticipants';
import type { Match, Participant } from '../engine/types';
import { IconCopy } from './BracketIcons';
import styles from './PhoneBracket.module.css';

interface NextUpBarProps {
  match: Match;
  p1: Participant | null;
  p2: Participant | null;
  onTapMatch: (match: Match) => void;
  onCopyMatch: (matchId: string) => void;
}

export function NextUpBar({
  match,
  p1,
  p2,
  onTapMatch,
  onCopyMatch,
}: NextUpBarProps) {
  if (!p1 || !p2) return null;

  return (
    <div className={styles.nextUpBar} role="region" aria-label="Next ready match">
      <button
        type="button"
        className={styles.nextUpMain}
        onClick={() => onTapMatch(match)}
      >
        <span className={styles.nextUpTag}>
          {match.status === 'live' ? 'LIVE' : 'NEXT'}
        </span>
        <span className={styles.nextUpNames}>
          {truncateDisplayName(p1.name, 14)} <em>vs</em>{' '}
          {truncateDisplayName(p2.name, 14)}
        </span>
        <span className={styles.nextUpHint}>Tap to score</span>
      </button>

      <button
        type="button"
        className={styles.nextUpCopyBtn}
        aria-label="Copy next match ping"
        title="Copy match ping"
        onClick={() => onCopyMatch(match.id)}
      >
        <IconCopy size={14} />
      </button>
    </div>
  );
}
