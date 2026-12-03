import { resolveBestOf } from './singleElim';
import type { Match, Participant, StandingRow, TournamentSettings } from './types';

/**
 * Computes total match count for a single Round Robin of N players: N * (N - 1) / 2.
 */
export function countRoundRobinMatches(playerCount: number): number {
  if (playerCount < 2) return 0;
  return (playerCount * (playerCount - 1)) / 2;
}

/**
 * Generates balanced Round Robin rounds using the Circle Method (Berger tables).
 * Every player plays every other player once, evenly distributed across rounds.
 */
export function buildRoundRobin(
  participants: Participant[],
  settings: TournamentSettings,
  options?: { groupId?: string; idPrefix?: string; startMatchNumber?: number },
): Match[] {
  if (participants.length < 2) return [];

  const prefix = options?.idPrefix ?? 'rr';
  const groupId = options?.groupId;
  let matchNum = options?.startMatchNumber ?? 1;

  const list: Array<Participant | null> = [...participants];
  if (list.length % 2 === 1) {
    list.push(null); // Ghost bye slot for odd counts
  }

  const n = list.length;
  const numRounds = n - 1;
  const half = n / 2;
  const matches: Match[] = [];

  const rotating = list.slice(1);
  const fixed = list[0];

  for (let r = 0; r < numRounds; r += 1) {
    const roundSlots = [fixed, ...rotating];
    const bestOf = resolveBestOf(settings, 'group', r, false);
    let mIdx = 0;

    for (let i = 0; i < half; i += 1) {
      const a = roundSlots[i];
      const b = roundSlots[n - 1 - i];
      if (!a || !b) continue; // skip bye round

      matches.push({
        id: `${prefix}-r${r}-m${mIdx}`,
        lane: 'group',
        groupId,
        round: r,
        index: mIdx++,
        matchNumber: matchNum++,
        p1: a.id,
        p2: b.id,
        score1: 0,
        score2: 0,
        bestOf,
        winnerId: null,
        loserId: null,
        status: 'ready',
      });
    }

    // Rotate clockwise
    const last = rotating.pop();
    if (last !== undefined) {
      rotating.unshift(last);
    }
  }

  return matches;
}

/**
 * Computes Round Robin / Group standings with full tiebreakers:
 * 1. Wins (descending)
 * 2. Head-to-head between tied players (for 2-way or mini-league ties)
 * 3. Score differential (scoreFor - scoreAgainst, descending)
 * 4. Seed (ascending)
 * Also marks `tied: true` when two adjacent rows share wins AND scoreDiff without H2H separation.
 */
export function computeStandings(
  participants: Participant[],
  matches: Match[],
  groupId?: string,
): StandingRow[] {
  const scopedMatches = groupId
    ? matches.filter((m) => m.lane === 'group' && m.groupId === groupId)
    : matches.filter((m) => m.lane === 'group');

  const rowsMap = new Map<string, StandingRow>();
  for (const p of participants) {
    rowsMap.set(p.id, {
      participantId: p.id,
      name: p.name,
      seed: p.seed,
      groupId,
      played: 0,
      wins: 0,
      losses: 0,
      scoreFor: 0,
      scoreAgainst: 0,
      scoreDiff: 0,
      tied: false,
      rank: 1,
    });
  }

  // Track head-to-head winners: key `${a}|${b}` => winnerId
  const h2h = new Map<string, string>();

  for (const m of scopedMatches) {
    if (m.status !== 'done' || !m.winnerId || !m.p1 || !m.p2) continue;
    const r1 = rowsMap.get(m.p1);
    const r2 = rowsMap.get(m.p2);
    if (!r1 || !r2) continue;

    r1.played += 1;
    r2.played += 1;

    const s1 = m.score1 === 0 && m.score2 === 0 ? (m.winnerId === m.p1 ? 1 : 0) : m.score1;
    const s2 = m.score1 === 0 && m.score2 === 0 ? (m.winnerId === m.p2 ? 1 : 0) : m.score2;

    r1.scoreFor += s1;
    r1.scoreAgainst += s2;
    r2.scoreFor += s2;
    r2.scoreAgainst += s1;

    if (m.winnerId === m.p1) {
      r1.wins += 1;
      r2.losses += 1;
    } else {
      r2.wins += 1;
      r1.losses += 1;
    }

    h2h.set(`${m.p1}|${m.p2}`, m.winnerId);
    h2h.set(`${m.p2}|${m.p1}`, m.winnerId);
  }

  const rows = Array.from(rowsMap.values()).map((r) => ({
    ...r,
    scoreDiff: r.scoreFor - r.scoreAgainst,
  }));

  rows.sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    const directWinner = h2h.get(`${a.participantId}|${b.participantId}`);
    if (directWinner === a.participantId) return -1;
    if (directWinner === b.participantId) return 1;
    if (b.scoreDiff !== a.scoreDiff) return b.scoreDiff - a.scoreDiff;
    return a.seed - b.seed;
  });

  // Mark remaining unseparated ties and assign rank
  for (let i = 0; i < rows.length; i += 1) {
    rows[i].rank = i + 1;
    if (i > 0) {
      const prev = rows[i - 1];
      const curr = rows[i];
      const direct = h2h.get(`${prev.participantId}|${curr.participantId}`);
      if (
        prev.wins === curr.wins &&
        prev.scoreDiff === curr.scoreDiff &&
        !direct &&
        (prev.played > 0 || curr.played > 0)
      ) {
        prev.tied = true;
        curr.tied = true;
      }
    }
  }

  return rows;
}
