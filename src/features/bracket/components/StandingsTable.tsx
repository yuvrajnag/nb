import { useMemo, useState } from 'react';
import { computeStandings } from '../engine/roundRobin';
import type { Match, TournamentState } from '../engine/types';
import styles from './StandingsTable.module.css';

interface StandingsTableProps {
  state: TournamentState;
  isViewerMode: boolean;
  onSelectMatch?: (match: Match) => void;
  onLaunchKnockout?: () => void;
  onSwitchToKnockoutView?: () => void;
}

export function StandingsTable({
  state,
  isViewerMode,
  onSelectMatch,
  onLaunchKnockout,
  onSwitchToKnockoutView,
}: StandingsTableProps) {
  const isGroups = state.settings.format === 'groups' && state.groups.length > 0;
  const [activeGroupId, setActiveGroupId] = useState<string>(
    isGroups ? state.groups[0].id : 'all',
  );

  const participantsById = useMemo(
    () => new Map(state.participants.map((p) => [p.id, p])),
    [state.participants],
  );

  const selectedGroup = isGroups
    ? state.groups.find((g) => g.id === activeGroupId) ?? state.groups[0]
    : null;

  const standings = useMemo(() => {
    if (selectedGroup) {
      const members = selectedGroup.participantIds
        .map((id) => participantsById.get(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));
      return computeStandings(members, state.matches, selectedGroup.id);
    }
    return computeStandings(state.participants, state.matches);
  }, [selectedGroup, participantsById, state.participants, state.matches]);

  const groupMatches = useMemo(() => {
    return state.matches.filter((m) => {
      if (m.lane !== 'group') return false;
      if (selectedGroup) return m.groupId === selectedGroup.id;
      return true;
    });
  }, [state.matches, selectedGroup]);

  const allGroupMatches = useMemo(
    () => state.matches.filter((m) => m.lane === 'group'),
    [state.matches],
  );
  const completedGroupMatches = allGroupMatches.filter((m) => m.status === 'done').length;
  const allGroupsDone =
    allGroupMatches.length > 0 && completedGroupMatches === allGroupMatches.length;

  const advanceCutoff = isGroups ? state.settings.groupAdvanceCount : 1;

  return (
    <div className={styles.wrap}>
      {isGroups && (
        <div className={styles.groupHeader}>
          <div className={styles.groupTabs} role="tablist" aria-label="Tournament groups">
            {state.groups.map((g) => {
              const gMatches = state.matches.filter((m) => m.groupId === g.id);
              const gDone = gMatches.filter((m) => m.status === 'done').length;
              return (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedGroup?.id === g.id}
                  className={`${styles.groupTab} ${
                    selectedGroup?.id === g.id ? styles.groupTabActive : ''
                  }`}
                  onClick={() => setActiveGroupId(g.id)}
                >
                  <span>{g.name}</span>
                  <span className={styles.groupCount}>
                    {gDone}/{gMatches.length}
                  </span>
                </button>
              );
            })}
          </div>

          {!state.knockoutStarted && !isViewerMode && onLaunchKnockout && (
            <button
              type="button"
              className={`${styles.knockoutCta} ${allGroupsDone ? styles.knockoutReady : ''}`}
              onClick={onLaunchKnockout}
            >
              {allGroupsDone
                ? 'Start Knockout Stage →'
                : `Start Knockout (${completedGroupMatches}/${allGroupMatches.length} done)`}
            </button>
          )}

          {state.knockoutStarted && onSwitchToKnockoutView && (
            <button
              type="button"
              className={styles.knockoutReady}
              onClick={onSwitchToKnockoutView}
            >
              View Knockout Bracket →
            </button>
          )}
        </div>
      )}

      {/* Standings Table */}
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>PLAYER</th>
              <th>P</th>
              <th>W</th>
              <th>L</th>
              <th>DIFF</th>
              <th>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((row) => {
              const qualifies = row.rank <= advanceCutoff && row.played > 0;
              return (
                <tr key={row.participantId} className={qualifies ? styles.qualRow : ''}>
                  <td className={styles.rankCell}>{row.rank}</td>
                  <td className={styles.nameCell}>
                    <span className={styles.seedTag}>#{row.seed}</span>
                    <span>{row.name}</span>
                  </td>
                  <td>{row.played}</td>
                  <td className={styles.winCell}>{row.wins}</td>
                  <td>{row.losses}</td>
                  <td className={row.scoreDiff >= 0 ? styles.diffPos : styles.diffNeg}>
                    {row.scoreDiff > 0 ? `+${row.scoreDiff}` : row.scoreDiff}
                  </td>
                  <td>
                    {row.tied ? (
                      <span className={styles.tieBadge}>TIE</span>
                    ) : qualifies ? (
                      <span className={styles.advBadge}>
                        {isGroups ? 'ADVANCES' : 'LEADER'}
                      </span>
                    ) : (
                      <span className={styles.neutralTag}>—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Group / Round Robin Match List */}
      {onSelectMatch && groupMatches.length > 0 && (
        <div className={styles.matchListSection}>
          <div className={styles.matchListHeader}>
            <span>
              {selectedGroup ? `${selectedGroup.name} MATCHES` : 'ROUND ROBIN MATCHES'}
            </span>
            <span className={styles.matchListSub}>Tap any match to report winner</span>
          </div>
          <div className={styles.matchGrid}>
            {groupMatches.map((m) => {
              const p1 = m.p1 ? participantsById.get(m.p1) : null;
              const p2 = m.p2 ? participantsById.get(m.p2) : null;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`${styles.rrMatchCard} ${
                    m.status === 'done' ? styles.rrDone : styles.rrReady
                  }`}
                  onClick={() => onSelectMatch(m)}
                >
                  <span className={styles.rrMeta}>
                    R{m.round + 1} · M{m.matchNumber}
                  </span>
                  <div className={styles.rrPlayers}>
                    <span className={m.winnerId === m.p1 ? styles.rrWinner : ''}>
                      {p1?.name ?? 'TBD'}
                    </span>
                    <span className={styles.rrScore}>
                      {m.status === 'done' ? `${m.score1} - ${m.score2}` : 'vs'}
                    </span>
                    <span className={m.winnerId === m.p2 ? styles.rrWinner : ''}>
                      {p2?.name ?? 'TBD'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
