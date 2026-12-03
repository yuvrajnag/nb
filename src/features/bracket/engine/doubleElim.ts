import { placeParticipantsIntoSeeds } from './seeding';
import { resolveBestOf } from './singleElim';
import type { Match, Participant, TournamentSettings } from './types';

/**
 * Generates a full Double Elimination bracket for 2..100 players:
 * - Winners Bracket (W rounds 0..R-1)
 * - Losers Bracket (L rounds 0..2*(R-1)-1) with alternating cross-over drop-ins
 *   so players who met in Winners don't immediately rematch in Losers
 * - Grand Final (GF1) + optional Bracket Reset (GF2) if Losers Champion wins GF1
 * - Automatic propagation of Round 1 BYEs and empty Losers slots
 */
export function buildDoubleElimination(
  participants: Participant[],
  settings: TournamentSettings,
): Match[] {
  if (participants.length < 2) return [];

  const { bracketSize, slots } = placeParticipantsIntoSeeds(participants);
  const totalWRounds = Math.log2(bracketSize);
  let matchNum = 1;

  // Special case: 2 players -> simple Winners Final + Grand Final (or single match)
  const wRounds: Match[][] = [];
  for (let r = 0; r < totalWRounds; r += 1) {
    const count = bracketSize / Math.pow(2, r + 1);
    const bestOf = resolveBestOf(settings, 'winners', r, false);
    const roundList: Match[] = [];
    for (let i = 0; i < count; i += 1) {
      roundList.push({
        id: `de-w-r${r}-m${i}`,
        lane: 'winners',
        round: r,
        index: i,
        matchNumber: matchNum++,
        p1: r === 0 ? (slots[i * 2]?.id ?? null) : null,
        p2: r === 0 ? (slots[i * 2 + 1]?.id ?? null) : null,
        score1: 0,
        score2: 0,
        bestOf,
        winnerId: null,
        loserId: null,
        status: 'pending',
      });
    }
    wRounds.push(roundList);
  }

  // Link Winners bracket internal feeds
  for (let r = 0; r < totalWRounds - 1; r += 1) {
    for (let i = 0; i < wRounds[r].length; i += 1) {
      wRounds[r][i].feedsInto = {
        matchId: wRounds[r + 1][Math.floor(i / 2)].id,
        slot: i % 2 === 0 ? 1 : 2,
      };
    }
  }

  // Build Losers bracket when bracketSize >= 4 (totalWRounds >= 2)
  const lRounds: Match[][] = [];
  const totalLRounds = totalWRounds >= 2 ? (totalWRounds - 1) * 2 : 0;

  for (let lr = 0; lr < totalLRounds; lr += 1) {
    // Pair of losers rounds share the same match count:
    // lr=0,1 => N/4; lr=2,3 => N/8; ...; lr=2*(R-1)-2, 2*(R-1)-1 => 1
    const pairIdx = Math.floor(lr / 2);
    const count = bracketSize / Math.pow(2, pairIdx + 2);
    const bestOf = resolveBestOf(settings, 'losers', lr, false);
    const list: Match[] = [];
    for (let i = 0; i < count; i += 1) {
      list.push({
        id: `de-l-r${lr}-m${i}`,
        lane: 'losers',
        round: lr,
        index: i,
        matchNumber: matchNum++,
        p1: null,
        p2: null,
        score1: 0,
        score2: 0,
        bestOf,
        winnerId: null,
        loserId: null,
        status: 'pending',
      });
    }
    lRounds.push(list);
  }

  // Link Losers internal feeds
  for (let lr = 0; lr < totalLRounds - 1; lr += 1) {
    const curr = lRounds[lr];
    const next = lRounds[lr + 1];
    if (lr % 2 === 0) {
      // Minor -> Major (same count, loser winner takes slot 2; W drop-down takes slot 1)
      for (let i = 0; i < curr.length; i += 1) {
        curr[i].feedsInto = {
          matchId: next[i].id,
          slot: 2,
        };
      }
    } else {
      // Major -> next Minor (halves match count)
      for (let i = 0; i < curr.length; i += 1) {
        curr[i].feedsInto = {
          matchId: next[Math.floor(i / 2)].id,
          slot: i % 2 === 0 ? 1 : 2,
        };
      }
    }
  }

  // Link Winners losers -> Losers bracket drop-in slots
  if (totalLRounds > 0) {
    // W Round 0 losers pair up into L Round 0
    for (let i = 0; i < wRounds[0].length; i += 1) {
      wRounds[0][i].loserFeedsInto = {
        matchId: lRounds[0][Math.floor(i / 2)].id,
        slot: i % 2 === 0 ? 1 : 2,
      };
    }

    // W Round r (r >= 1) losers drop into L Round (2*r - 1) slot 1 with alternating reversal
    // to prevent immediate rematches
    for (let wr = 1; wr < totalWRounds; wr += 1) {
      const targetLR = 2 * wr - 1;
      const lTargets = lRounds[targetLR];
      const reverseOrder = wr % 2 === 1 && lTargets.length > 1;
      for (let i = 0; i < wRounds[wr].length; i += 1) {
        const mappedIndex = reverseOrder ? lTargets.length - 1 - i : i;
        wRounds[wr][i].loserFeedsInto = {
          matchId: lTargets[mappedIndex].id,
          slot: 1,
        };
      }
    }
  }

  // Grand Final (GF1) + optional Bracket Reset (GF2)
  const gf1: Match = {
    id: 'de-gf-m0',
    lane: 'grand_final',
    round: 0,
    index: 0,
    matchNumber: matchNum++,
    p1: null,
    p2: null,
    score1: 0,
    score2: 0,
    bestOf: resolveBestOf(settings, 'grand_final', 0, true),
    winnerId: null,
    loserId: null,
    status: 'pending',
  };

  const wFinal = wRounds[totalWRounds - 1][0];
  wFinal.feedsInto = { matchId: gf1.id, slot: 1 };

  if (totalLRounds > 0) {
    const lFinal = lRounds[totalLRounds - 1][0];
    lFinal.feedsInto = { matchId: gf1.id, slot: 2 };
  } else {
    // 2-player edge case: W0 loser also enters GF slot 2
    wFinal.loserFeedsInto = { matchId: gf1.id, slot: 2 };
  }

  const allMatches: Match[] = [...wRounds.flat(), ...lRounds.flat(), gf1];

  if (settings.grandFinalReset && totalLRounds > 0) {
    const gf2: Match = {
      id: 'de-gf-m1',
      lane: 'grand_final',
      round: 1,
      index: 0,
      matchNumber: matchNum++,
      p1: null,
      p2: null,
      score1: 0,
      score2: 0,
      bestOf: resolveBestOf(settings, 'grand_final', 1, true),
      winnerId: null,
      loserId: null,
      status: 'pending',
      isGrandFinalReset: true,
    };
    gf1.feedsInto = { matchId: gf2.id, slot: 1 };
    allMatches.push(gf2);
  }

  // Resolve Round 1 BYEs in Winners and mark any L0 matches whose BOTH feeders are BYEs as BYE
  const byId = new Map<string, Match>(allMatches.map((m) => [m.id, m]));
  const byeMatchIds = new Set<string>();

  for (const m of wRounds[0]) {
    if (m.p1 && !m.p2) {
      m.status = 'bye';
      m.winnerId = m.p1;
      m.score1 = 1;
      byeMatchIds.add(m.id);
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
      byeMatchIds.add(m.id);
      if (m.feedsInto) {
        const target = byId.get(m.feedsInto.matchId);
        if (target) {
          if (m.feedsInto.slot === 1) target.p1 = m.p2;
          else target.p2 = m.p2;
        }
      }
    } else if (!m.p1 && !m.p2) {
      m.status = 'bye';
      byeMatchIds.add(m.id);
    }
  }

  // In Losers Round 0, if both feeding W0 matches were BYEs (no losers will ever arrive), mark L0 as bye
  if (totalLRounds > 0) {
    for (let i = 0; i < lRounds[0].length; i += 1) {
      const f1 = wRounds[0][i * 2];
      const f2 = wRounds[0][i * 2 + 1];
      if (f1 && f2 && byeMatchIds.has(f1.id) && byeMatchIds.has(f2.id)) {
        lRounds[0][i].status = 'bye';
      }
    }
  }

  for (const m of allMatches) {
    if (m.status !== 'bye') {
      m.status = m.p1 && m.p2 ? 'ready' : 'pending';
    }
  }

  return allMatches;
}
