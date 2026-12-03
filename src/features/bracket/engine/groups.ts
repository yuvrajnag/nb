import { buildRoundRobin, computeStandings, countRoundRobinMatches } from './roundRobin';
import { buildSingleElimination } from './singleElim';
import type { GroupDefinition, Match, Participant, TournamentSettings } from './types';

/**
 * Splits participants into balanced groups of 4..6 players using snake seeding
 * (Group A gets 1, 8, 9...; Group B gets 2, 7, 10...) so top seeds stay separated.
 */
export function buildGroupsStage(
  participants: Participant[],
  settings: TournamentSettings,
): { groups: GroupDefinition[]; matches: Match[] } {
  if (participants.length < 4) {
    return {
      groups: [
        {
          id: 'grp-A',
          name: 'GROUP A',
          participantIds: participants.map((p) => p.id),
        },
      ],
      matches: buildRoundRobin(participants, settings, {
        groupId: 'grp-A',
        idPrefix: 'grp-A',
      }),
    };
  }

  const desiredSize = Math.min(6, Math.max(4, settings.groupSize || 4));
  const numGroups = Math.max(2, Math.round(participants.length / desiredSize));

  const groups: GroupDefinition[] = Array.from({ length: numGroups }, (_, idx) => {
    const letter =
      idx < 26
        ? String.fromCharCode(65 + idx)
        : `G${idx + 1}`;
    return {
      id: `grp-${letter}`,
      name: `GROUP ${letter}`,
      participantIds: [],
    };
  });

  // Snake seeding distribution
  participants.forEach((p, idx) => {
    const row = Math.floor(idx / numGroups);
    const col = idx % numGroups;
    const gIdx = row % 2 === 0 ? col : numGroups - 1 - col;
    groups[gIdx].participantIds.push(p.id);
  });

  const byId = new Map(participants.map((p) => [p.id, p]));
  let matchCounter = 1;
  const allMatches: Match[] = [];

  for (const g of groups) {
    const members = g.participantIds
      .map((id) => byId.get(id))
      .filter((p): p is Participant => Boolean(p));
    const gMatches = buildRoundRobin(members, settings, {
      groupId: g.id,
      idPrefix: g.id,
      startMatchNumber: matchCounter,
    });
    matchCounter += gMatches.length;
    allMatches.push(...gMatches);
  }

  return { groups, matches: allMatches };
}

/**
 * Estimates total matches in a Groups -> Knockout tournament so the organizer
 * sees exact workload before generating.
 */
export function estimateGroupsMatches(
  playerCount: number,
  groupSize = 4,
  advancePerGroup: 1 | 2 = 2,
): { groupCount: number; groupMatches: number; knockoutMatches: number; total: number } {
  if (playerCount < 4) {
    const gm = countRoundRobinMatches(playerCount);
    return { groupCount: 1, groupMatches: gm, knockoutMatches: 0, total: gm };
  }
  const desired = Math.min(6, Math.max(4, groupSize));
  const groupCount = Math.max(2, Math.round(playerCount / desired));
  const base = Math.floor(playerCount / groupCount);
  const extra = playerCount % groupCount;

  let groupMatches = 0;
  for (let i = 0; i < groupCount; i += 1) {
    const sz = base + (i < extra ? 1 : 0);
    groupMatches += countRoundRobinMatches(sz);
  }

  const advancers = Math.min(playerCount, groupCount * advancePerGroup);
  const knockoutMatches = advancers >= 2 ? advancers - 1 : 0;
  return {
    groupCount,
    groupMatches,
    knockoutMatches,
    total: groupMatches + knockoutMatches,
  };
}

/**
 * Builds the Stage 2 Single Elimination knockout bracket from the top 1 or 2
 * players in each completed group (cross-seeded: Group A #1 vs Group B #2).
 */
export function buildKnockoutFromGroups(
  participants: Participant[],
  groups: GroupDefinition[],
  groupMatches: Match[],
  settings: TournamentSettings,
): Match[] {
  const byId = new Map(participants.map((p) => [p.id, p]));
  const advanceCount = settings.groupAdvanceCount;
  const qualifiersByRank: Participant[][] = Array.from({ length: advanceCount }, () => []);

  for (const g of groups) {
    const members = g.participantIds
      .map((id) => byId.get(id))
      .filter((p): p is Participant => Boolean(p));
    const standings = computeStandings(members, groupMatches, g.id);
    for (let k = 0; k < advanceCount; k += 1) {
      const row = standings[k];
      if (row) {
        const p = byId.get(row.participantId);
        if (p) qualifiersByRank[k].push(p);
      }
    }
  }

  // Order qualifiers: all Group #1s first, then reversed Group #2s so same-group teams land on opposite halves
  const orderedQualifiers: Participant[] = [
    ...qualifiersByRank[0],
    ...(qualifiersByRank[1] ? [...qualifiersByRank[1]].reverse() : []),
  ].map((p, idx) => ({ ...p, seed: idx + 1 }));

  if (orderedQualifiers.length < 2) return [];

  const nextMatchNumber = groupMatches.length + 1;
  return buildSingleElimination(orderedQualifiers, settings, {
    idPrefix: 'ko',
    startMatchNumber: nextMatchNumber,
  });
}
