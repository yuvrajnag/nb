import { placeParticipantsIntoSeeds } from './seeding';
import type { BestOfValue, Match, Participant, TournamentSettings } from './types';

export function resolveBestOf(
  settings: TournamentSettings,
  lane: string,
  round: number,
  isFinal = false,
): BestOfValue {
  if (isFinal && settings.bestOfPerRound.finals) {
    return settings.bestOfPerRound.finals;
  }
  const key = `${lane}:${round}`;
  if (settings.bestOfPerRound[key]) {
    return settings.bestOfPerRound[key];
  }
  return settings.bestOfDefault;
}

export function getElimRoundLabel(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - 1 - round;
  if (fromEnd === 0) return 'FINALS';
  if (fromEnd === 1) return 'SEMIFINALS';
  if (fromEnd === 2) return 'QUARTERFINALS';
  return `ROUND ${round + 1}`;
}

/**
 * Generates a Single Elimination bracket for 2..100 players (next power of 2 up to 128).
 * - Standard balanced seeding (1vN, 2vN-1) so top seeds get all BYEs
 * - Optional third-place match fed by Semifinal losers
 * - Automatically advances all Round 1 BYEs into Round 2
 */
export function buildSingleElimination(
  participants: Participant[],
  settings: TournamentSettings,
  options?: { idPrefix?: string; startMatchNumber?: number },
): Match[] {
  if (participants.length < 2) return [];

  const prefix = options?.idPrefix ?? 'se';
  let matchNum = options?.startMatchNumber ?? 1;
  const { bracketSize, slots } = placeParticipantsIntoSeeds(participants);
  const totalRounds = Math.log2(bracketSize);

  const rounds: Match[][] = [];

  for (let r = 0; r < totalRounds; r += 1) {
    const count = bracketSize / Math.pow(2, r + 1);
    const isFinal = r === totalRounds - 1;
    const bestOf = resolveBestOf(settings, 'winners', r, isFinal);
    const roundMatches: Match[] = [];

    for (let i = 0; i < count; i += 1) {
      const id = `${prefix}-w-r${r}-m${i}`;
      const p1 = r === 0 ? (slots[i * 2]?.id ?? null) : null;
      const p2 = r === 0 ? (slots[i * 2 + 1]?.id ?? null) : null;

      roundMatches.push({
        id,
        lane: 'winners',
        round: r,
        index: i,
        matchNumber: matchNum++,
        p1,
        p2,
        score1: 0,
        score2: 0,
        bestOf,
        winnerId: null,
        loserId: null,
        status: 'pending',
      });
    }
    rounds.push(roundMatches);
  }

  // Link feedsInto pointers
  for (let r = 0; r < totalRounds - 1; r += 1) {
    const curr = rounds[r];
    const next = rounds[r + 1];
    for (let i = 0; i < curr.length; i += 1) {
      curr[i].feedsInto = {
        matchId: next[Math.floor(i / 2)].id,
        slot: i % 2 === 0 ? 1 : 2,
      };
    }
  }

  const allMatches = rounds.flat();

  // Optional 3rd-place match when there are at least 4 players (Semifinals exist)
  if (settings.thirdPlaceMatch && totalRounds >= 2 && participants.length >= 4) {
    const thirdId = `${prefix}-third-m0`;
    const semis = rounds[totalRounds - 2];
    const thirdMatch: Match = {
      id: thirdId,
      lane: 'third_place',
      round: totalRounds - 1,
      index: 0,
      matchNumber: matchNum++,
      p1: null,
      p2: null,
      score1: 0,
      score2: 0,
      bestOf: resolveBestOf(settings, 'third_place', 0, false),
      winnerId: null,
      loserId: null,
      status: 'pending',
    };
    if (semis[0]) semis[0].loserFeedsInto = { matchId: thirdId, slot: 1 };
    if (semis[1]) semis[1].loserFeedsInto = { matchId: thirdId, slot: 2 };
    allMatches.push(thirdMatch);
  }

  // Auto-resolve Round 1 BYEs and mark ready matches
  const byId = new Map<string, Match>(allMatches.map((m) => [m.id, m]));
  for (const m of rounds[0]) {
    if (m.p1 && !m.p2) {
      m.status = 'bye';
      m.winnerId = m.p1;
      m.score1 = 1;
      if (m.feedsInto) {
        const target = byId.get(m.feedsInto.matchId);
        if (target) {
          if (m.feedsInto.slot === 1) target.p1 = m.p1;
          else target.p2 = m.p1;
        }
      }
    } else if (!m.p1 && m.p2) {
      m.status = 'bye';
      m.winnerId = m.p2;
      m.score2 = 1;
      if (m.feedsInto) {
        const target = byId.get(m.feedsInto.matchId);
        if (target) {
          if (m.feedsInto.slot === 1) target.p1 = m.p2;
          else target.p2 = m.p2;
        }
      }
    } else if (!m.p1 && !m.p2) {
      m.status = 'bye';
    }
  }

  // Set initial ready statuses across all rounds
  for (const m of allMatches) {
    if (m.status !== 'bye') {
      m.status = m.p1 && m.p2 ? 'ready' : 'pending';
    }
  }

  return allMatches;
}
