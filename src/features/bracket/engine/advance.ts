import { buildDoubleElimination } from './doubleElim';
import { buildGroupsStage } from './groups';
import { buildRoundRobin } from './roundRobin';
import { buildSingleElimination } from './singleElim';
import type {
  GroupDefinition,
  Match,
  MatchOutcomeNote,
  Participant,
  TournamentSettings,
  TournamentState,
} from './types';

export function buildMatchesForFormat(
  participants: Participant[],
  settings: TournamentSettings,
): { matches: Match[]; groups: GroupDefinition[] } {
  if (participants.length < 2) {
    return { matches: [], groups: [] };
  }

  switch (settings.format) {
    case 'single_elim':
      return {
        matches: buildSingleElimination(participants, settings),
        groups: [],
      };
    case 'double_elim':
      return {
        matches: buildDoubleElimination(participants, settings),
        groups: [],
      };
    case 'round_robin':
      return {
        matches: buildRoundRobin(participants, settings),
        groups: [],
      };
    case 'groups':
      return buildGroupsStage(participants, settings);
  }
}

/**
 * Counts how many downstream already-completed matches would be cleared if `matchId`
 * is edited or cleared. Used to decide whether to ask the organizer for confirmation.
 */
export function countAffectedDownstream(
  matches: Match[],
  matchId: string,
): number {
  const byId = new Map(matches.map((m) => [m.id, m]));
  const start = byId.get(matchId);
  if (!start) return 0;

  const visited = new Set<string>();
  const queue: string[] = [];

  if (start.feedsInto) queue.push(start.feedsInto.matchId);
  if (start.loserFeedsInto) queue.push(start.loserFeedsInto.matchId);

  let playedCount = 0;
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);

    const m = byId.get(id);
    if (!m) continue;
    if (m.status === 'done' || m.status === 'live') {
      playedCount += 1;
    }
    if (m.feedsInto) queue.push(m.feedsInto.matchId);
    if (m.loserFeedsInto) queue.push(m.loserFeedsInto.matchId);
  }

  return playedCount;
}

/**
 * Structural-sharing helper: updates only touched matches by ID without deep-cloning
 * every untouched match in a 100-player bracket.
 */
function commitMatchUpdates(
  matches: Match[],
  updates: Map<string, Match>,
): Match[] {
  if (updates.size === 0) return matches;
  return matches.map((m) => updates.get(m.id) ?? m);
}

function getMutable(
  byId: Map<string, Match>,
  updates: Map<string, Match>,
  id: string,
): Match | undefined {
  const existing = updates.get(id);
  if (existing) return existing;
  const orig = byId.get(id);
  if (!orig) return undefined;
  const copy = { ...orig };
  updates.set(id, copy);
  return copy;
}

/**
 * Cascade-clears a specific slot (1 or 2) in a downstream match and recursively
 * clears anything that depended on that downstream match's previous winner/loser.
 */
function clearDownstreamSlot(
  byId: Map<string, Match>,
  updates: Map<string, Match>,
  targetMatchId: string,
  slot: 1 | 2,
) {
  const target = getMutable(byId, updates, targetMatchId);
  if (!target) return;

  if (slot === 1) target.p1 = null;
  else target.p2 = null;

  const hadResult = target.winnerId !== null || target.status === 'done' || target.status === 'live';
  target.score1 = 0;
  target.score2 = 0;
  target.winnerId = null;
  target.loserId = null;
  target.outcomeNote = undefined;
  if (target.status !== 'bye') {
    target.status = target.p1 && target.p2 ? 'ready' : 'pending';
  }

  if (hadResult) {
    if (target.feedsInto) {
      clearDownstreamSlot(byId, updates, target.feedsInto.matchId, target.feedsInto.slot);
    }
    if (target.loserFeedsInto) {
      clearDownstreamSlot(
        byId,
        updates,
        target.loserFeedsInto.matchId,
        target.loserFeedsInto.slot,
      );
    }
    // If GF1 cleared, also clear GF2 both slots
    if (target.lane === 'grand_final' && target.round === 0 && target.feedsInto) {
      clearDownstreamSlot(byId, updates, target.feedsInto.matchId, 1);
      clearDownstreamSlot(byId, updates, target.feedsInto.matchId, 2);
    }
  }
}

/**
 * Checks if a Losers bracket match has 1 player present and its other feeder is a BYE
 * match (meaning no opponent can ever arrive) — if so, auto-advances that player.
 */
function propagateLosersByes(
  matches: Match[],
  byId: Map<string, Match>,
  updates: Map<string, Match>,
) {
  // Build feeder map for losers matches
  const feedersByTarget = new Map<string, Array<{ matchId: string; slot: 1 | 2 }>>();
  for (const m of matches) {
    const cur = updates.get(m.id) ?? m;
    if (cur.feedsInto) {
      const list = feedersByTarget.get(cur.feedsInto.matchId) ?? [];
      list.push({ matchId: cur.id, slot: cur.feedsInto.slot });
      feedersByTarget.set(cur.feedsInto.matchId, list);
    }
    if (cur.loserFeedsInto) {
      const list = feedersByTarget.get(cur.loserFeedsInto.matchId) ?? [];
      list.push({ matchId: cur.id, slot: cur.loserFeedsInto.slot });
      feedersByTarget.set(cur.loserFeedsInto.matchId, list);
    }
  }

  let changed = true;
  let guard = 0;
  while (changed && guard < 12) {
    changed = false;
    guard += 1;

    for (const m of matches) {
      const cur = updates.get(m.id) ?? m;
      if (cur.lane !== 'losers' || cur.status === 'done' || cur.status === 'bye') continue;
      const hasP1 = Boolean(cur.p1);
      const hasP2 = Boolean(cur.p2);
      if (hasP1 === hasP2) continue; // either both present or both empty

      const missingSlot: 1 | 2 = hasP1 ? 2 : 1;
      const feeders = feedersByTarget.get(cur.id) ?? [];
      const missingFeeder = feeders.find((f) => f.slot === missingSlot);
      if (!missingFeeder) continue;

      const feederMatch = updates.get(missingFeeder.matchId) ?? byId.get(missingFeeder.matchId);
      if (feederMatch && feederMatch.status === 'bye' && !feederMatch.loserId) {
        // Other side was a BYE in Winners (no loser drops down) -> auto-advance!
        const mutable = getMutable(byId, updates, cur.id);
        if (!mutable) continue;
        const advPlayer = mutable.p1 ?? mutable.p2;
        if (!advPlayer) continue;
        mutable.status = 'bye';
        mutable.winnerId = advPlayer;
        mutable.loserId = null;
        if (mutable.feedsInto) {
          const nextTarget = getMutable(byId, updates, mutable.feedsInto.matchId);
          if (nextTarget) {
            if (mutable.feedsInto.slot === 1) nextTarget.p1 = advPlayer;
            else nextTarget.p2 = advPlayer;
            if (nextTarget.status !== 'bye') {
              nextTarget.status = nextTarget.p1 && nextTarget.p2 ? 'ready' : 'pending';
            }
          }
        }
        changed = true;
      }
    }
  }
}

export interface ScoreMatchPayload {
  winnerId: string;
  score1: number;
  score2: number;
  outcomeNote?: MatchOutcomeNote;
}

export function applyMatchResult(
  state: TournamentState,
  matchId: string,
  payload: ScoreMatchPayload,
): TournamentState {
  const byId = new Map(state.matches.map((m) => [m.id, m]));
  const orig = byId.get(matchId);
  if (!orig || !orig.p1 || !orig.p2 || orig.status === 'bye') {
    return state;
  }

  const winnerId =
    payload.winnerId === orig.p1 || payload.winnerId === orig.p2
      ? payload.winnerId
      : orig.p1;
  const loserId = winnerId === orig.p1 ? orig.p2 : orig.p1;

  const updates = new Map<string, Match>();
  const match = getMutable(byId, updates, matchId)!;

  const prevWinner = match.winnerId;
  const prevLoser = match.loserId;

  // If winner changed from a previous result, cascade-clear downstream first
  if (prevWinner && prevWinner !== winnerId) {
    if (match.feedsInto) {
      clearDownstreamSlot(byId, updates, match.feedsInto.matchId, match.feedsInto.slot);
    }
    if (match.loserFeedsInto && prevLoser !== loserId) {
      clearDownstreamSlot(
        byId,
        updates,
        match.loserFeedsInto.matchId,
        match.loserFeedsInto.slot,
      );
    }
    if (match.lane === 'grand_final' && match.round === 0 && match.feedsInto) {
      clearDownstreamSlot(byId, updates, match.feedsInto.matchId, 1);
      clearDownstreamSlot(byId, updates, match.feedsInto.matchId, 2);
    }
  }

  match.score1 = Math.max(0, payload.score1);
  match.score2 = Math.max(0, payload.score2);
  match.winnerId = winnerId;
  match.loserId = loserId;
  match.outcomeNote = payload.outcomeNote ?? 'normal';
  match.status = 'done';

  // Grand Final special logic (Double Elimination Bracket Reset):
  // If GF1 is won by p2 (Losers Champion) and GF2 exists, populate GF2 with p1 vs p2.
  // If GF1 is won by p1 (Winners Champion), GF2 is not needed (stays pending/skipped).
  if (match.lane === 'grand_final' && match.round === 0) {
    if (match.feedsInto) {
      const gf2 = getMutable(byId, updates, match.feedsInto.matchId);
      if (gf2 && gf2.isGrandFinalReset) {
        if (winnerId === match.p2) {
          gf2.p1 = match.p1;
          gf2.p2 = match.p2;
          gf2.status = 'ready';
        } else {
          gf2.p1 = null;
          gf2.p2 = null;
          gf2.winnerId = null;
          gf2.loserId = null;
          gf2.score1 = 0;
          gf2.score2 = 0;
          gf2.status = 'pending';
        }
      }
    }
  } else {
    // Standard winner advancement
    if (match.feedsInto) {
      const next = getMutable(byId, updates, match.feedsInto.matchId);
      if (next) {
        if (match.feedsInto.slot === 1) next.p1 = winnerId;
        else next.p2 = winnerId;
        if (next.status !== 'bye') {
          next.status = next.p1 && next.p2 ? 'ready' : 'pending';
        }
      }
    }

    // Standard loser drop-down (Double Elimination & 3rd-place match)
    if (match.loserFeedsInto) {
      const loserTarget = getMutable(byId, updates, match.loserFeedsInto.matchId);
      if (loserTarget) {
        if (match.loserFeedsInto.slot === 1) loserTarget.p1 = loserId;
        else loserTarget.p2 = loserId;
        if (loserTarget.status !== 'bye') {
          loserTarget.status =
            loserTarget.p1 && loserTarget.p2 ? 'ready' : 'pending';
        }
      }
    }
  }

  if (state.settings.format === 'double_elim') {
    propagateLosersByes(state.matches, byId, updates);
  }

  const nextMatches = commitMatchUpdates(state.matches, updates);
  const pMap = new Map(state.participants.map((p) => [p.id, p.name]));
  const wName = pMap.get(winnerId) ?? 'Winner';
  const lName = pMap.get(loserId) ?? 'Opponent';
  const scoreStr =
    match.score1 > 0 || match.score2 > 0
      ? ` (${match.score1}-${match.score2})`
      : '';
  const noteStr =
    match.outcomeNote && match.outcomeNote !== 'normal'
      ? ` [${match.outcomeNote.toUpperCase()}]`
      : '';

  return {
    ...state,
    started: true,
    updatedAt: Date.now(),
    matches: nextMatches,
    activityLog: [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        label: `M${match.matchNumber}: ${wName} beat ${lName}${scoreStr}${noteStr}`,
      },
      ...state.activityLog.slice(0, 49),
    ],
  };
}

export function clearMatchResult(
  state: TournamentState,
  matchId: string,
): TournamentState {
  const byId = new Map(state.matches.map((m) => [m.id, m]));
  const orig = byId.get(matchId);
  if (!orig || orig.status === 'bye') return state;

  const updates = new Map<string, Match>();
  const match = getMutable(byId, updates, matchId)!;

  match.score1 = 0;
  match.score2 = 0;
  match.winnerId = null;
  match.loserId = null;
  match.outcomeNote = undefined;
  match.status = match.p1 && match.p2 ? 'ready' : 'pending';

  if (match.feedsInto) {
    clearDownstreamSlot(byId, updates, match.feedsInto.matchId, match.feedsInto.slot);
  }
  if (match.loserFeedsInto) {
    clearDownstreamSlot(
      byId,
      updates,
      match.loserFeedsInto.matchId,
      match.loserFeedsInto.slot,
    );
  }
  if (match.lane === 'grand_final' && match.round === 0 && match.feedsInto) {
    clearDownstreamSlot(byId, updates, match.feedsInto.matchId, 1);
    clearDownstreamSlot(byId, updates, match.feedsInto.matchId, 2);
  }

  return {
    ...state,
    updatedAt: Date.now(),
    matches: commitMatchUpdates(state.matches, updates),
    activityLog: [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        label: `M${match.matchNumber}: Result cleared`,
      },
      ...state.activityLog.slice(0, 49),
    ],
  };
}

export function toggleMatchLive(
  state: TournamentState,
  matchId: string,
): TournamentState {
  const nextMatches = state.matches.map((m) => {
    if (m.id !== matchId || !m.p1 || !m.p2 || m.status === 'done' || m.status === 'bye') {
      return m;
    }
    return { ...m, status: m.status === 'live' ? ('ready' as const) : ('live' as const) };
  });
  return { ...state, updatedAt: Date.now(), matches: nextMatches };
}

export function swapMatchSides(
  state: TournamentState,
  matchId: string,
): TournamentState {
  const nextMatches = state.matches.map((m) => {
    if (m.id !== matchId || m.status === 'bye') return m;
    return {
      ...m,
      p1: m.p2,
      p2: m.p1,
      score1: m.score2,
      score2: m.score1,
    };
  });
  return { ...state, updatedAt: Date.now(), matches: nextMatches };
}

/**
 * Determines the current Tournament Champion (if decided).
 */
export function getChampionId(state: TournamentState): string | null {
  if (state.matches.length === 0) return null;

  if (state.settings.format === 'double_elim') {
    const gf2 = state.matches.find(
      (m) => m.lane === 'grand_final' && m.isGrandFinalReset,
    );
    const gf1 = state.matches.find(
      (m) => m.lane === 'grand_final' && m.round === 0,
    );
    if (!gf1 || gf1.status !== 'done' || !gf1.winnerId) return null;
    // If winners champ (p1) won GF1, they are immediately champion
    if (gf1.winnerId === gf1.p1) return gf1.winnerId;
    // Otherwise check GF2 if bracket reset is enabled
    if (gf2) {
      return gf2.status === 'done' ? gf2.winnerId : null;
    }
    return gf1.winnerId;
  }

  if (state.settings.format === 'single_elim' || (state.settings.format === 'groups' && state.knockoutStarted)) {
    const winnerMatches = state.matches.filter((m) => m.lane === 'winners');
    if (winnerMatches.length === 0) return null;
    const maxRound = Math.max(...winnerMatches.map((m) => m.round));
    const finalMatch = winnerMatches.find((m) => m.round === maxRound);
    return finalMatch?.status === 'done' ? finalMatch.winnerId : null;
  }

  return null;
}

/**
 * Checks whether a specific (lane, round) just finished its last playable match.
 */
export function isRoundComplete(
  matches: Match[],
  lane: Match['lane'],
  round: number,
): boolean {
  const roundMatches = matches.filter((m) => m.lane === lane && m.round === round);
  if (roundMatches.length === 0) return false;
  const playable = roundMatches.filter((m) => m.status !== 'bye');
  if (playable.length === 0) return false;
  return playable.every((m) => m.status === 'done');
}
