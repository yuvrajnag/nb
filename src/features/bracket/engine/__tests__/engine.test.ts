import { describe, expect, it } from 'vitest';
import {
  applyMatchResult,
  buildMatchesForFormat,
  clearMatchResult,
  countAffectedDownstream,
  getChampionId,
  isRoundComplete,
} from '../advance';
import { generateAnnouncement, splitAnnouncement } from '../announcements';
import { createDrawSeedCode, drawParticipants } from '../draw';
import { buildGroupsStage, buildKnockoutFromGroups, estimateGroupsMatches } from '../groups';
import {
  canRedo,
  canUndo,
  createUndoStack,
  pushHistory,
  redoHistory,
  undoHistory,
} from '../history';
import { layoutBracket } from '../layout';
import {
  disambiguateDuplicateParticipants,
  parseParticipants,
  removeDuplicateParticipants,
} from '../parseParticipants';
import { buildRoundRobin, computeStandings } from '../roundRobin';
import { generateSeedOrder, placeParticipantsIntoSeeds } from '../seeding';
import { decodeShareHash, encodeShareHash } from '../serialize';
import type { Participant, TournamentSettings, TournamentState } from '../types';

function defaultSettings(overrides: Partial<TournamentSettings> = {}): TournamentSettings {
  return {
    format: 'single_elim',
    bestOfDefault: 1,
    bestOfPerRound: {},
    thirdPlaceMatch: false,
    grandFinalReset: true,
    drawMode: 'random',
    scoringMode: 'quick',
    density: 'comfortable',
    copyFormat: 'chat',
    groupSize: 4,
    groupAdvanceCount: 2,
    announcementHeader: '',
    announcementFooter: '',
    ...overrides,
  };
}

function makePlayers(n: number): Participant[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p-${i + 1}`,
    name: `@Player${i + 1}`,
    seed: i + 1,
  }));
}

function makeState(
  participants: Participant[],
  settingsOverrides: Partial<TournamentSettings> = {},
): TournamentState {
  const settings = defaultSettings(settingsOverrides);
  const { matches, groups } = buildMatchesForFormat(participants, settings);
  return {
    id: 'test-1',
    name: 'BLAZE CHAMPIONSHIP S01',
    game: 'Plato Ocho',
    createdAt: 1,
    updatedAt: 1,
    started: false,
    drawSeedCode: 'DRAW-7F3K',
    participants,
    groups,
    knockoutStarted: false,
    matches,
    settings,
    activityLog: [],
  };
}

describe('parseParticipants', () => {
  it('parses the mixed paragraph from spec section 3.1 accurately', () => {
    const raw = `@Sarlix @zuriah, kithv, @Zeux_ ; Dice
1. Viinay
2) HawtShot - diviii
Team Alpha, Team Bravo`;

    const res = parseParticipants(raw);
    expect(res.names.map((p) => p.name)).toEqual([
      'Viinay',
      'HawtShot',
      '@Sarlix',
      '@zuriah',
      'kithv',
      '@Zeux_',
      'Dice',
      'diviii',
      'Team Alpha',
      'Team Bravo',
    ]);
    // 1. Viinay pinned to seed 1, 2) HawtShot pinned to seed 2
    expect(res.names[0].seed).toBe(1);
    expect(res.names[1].seed).toBe(2);
  });

  it('parses acceptance test "@a @b, c; d\\n1. e" into exactly 5 players keeping @', () => {
    const res = parseParticipants('@a @b, c; d\n1. e');
    expect(res.names).toHaveLength(5);
    expect(res.names.map((p) => p.name)).toContain('@a');
    expect(res.names.map((p) => p.name)).toContain('@b');
    expect(res.names.map((p) => p.name)).toContain('c');
    expect(res.names.map((p) => p.name)).toContain('d');
    expect(res.names.map((p) => p.name)).toContain('e');
  });

  it('does NOT split mid-word @ like emails or @b@c', () => {
    const res = parseParticipants('@a @b@c, me@mail.com');
    expect(res.names.map((p) => p.name)).toEqual(['@a', '@b@c', 'me@mail.com']);
  });

  it('handles single-line spaces toggle only when no commas or @ exist', () => {
    const off = parseParticipants('Alpha Beta Gamma');
    expect(off.canSplitOnSpaces).toBe(true);
    expect(off.names).toHaveLength(1);

    const on = parseParticipants('Alpha Beta Gamma', { splitOnSpaces: true });
    expect(on.names.map((p) => p.name)).toEqual(['Alpha', 'Beta', 'Gamma']);
  });

  it('flags duplicates case-insensitively ignoring leading @ and offers remove/keep-both fixes', () => {
    const res = parseParticipants('@Sarlix, sarlix, @zuriah');
    expect(res.duplicates).toHaveLength(1);
    expect(res.names[0].isDuplicate).toBe(true);
    expect(res.names[1].isDuplicate).toBe(true);

    const removed = removeDuplicateParticipants(res.names);
    expect(removed.map((p) => p.name)).toEqual(['@Sarlix', '@zuriah']);

    const both = disambiguateDuplicateParticipants(res.names);
    expect(both.map((p) => p.name)).toEqual(['@Sarlix', 'sarlix 2', '@zuriah']);
  });

  it('caps at 100 names and returns explicit warning for 20 over-limit names', () => {
    const raw = Array.from({ length: 120 }, (_, i) => `@Player${i + 1}`).join('\n');
    const res = parseParticipants(raw);
    expect(res.names).toHaveLength(100);
    expect(res.overLimit).toHaveLength(20);
    expect(res.warnings.some((w) => w.includes('20 names over the limit'))).toBe(true);
  });

  it('parses trailing seed "#3" and group tag "[A]"', () => {
    const res = parseParticipants('Alpha [A], Beta #1 [B], Gamma');
    expect(res.names[0].name).toBe('Beta');
    expect(res.names[0].groupTag).toBe('B');
    expect(res.names[1].groupTag).toBe('A');
  });
});

describe('seeding, draw, and single elimination', () => {
  it('places seeds 1 and 2 in opposite halves and assigns BYEs to top seeds', () => {
    const order8 = generateSeedOrder(8);
    expect(order8).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);

    // 11 players -> 16 slots -> top 5 seeds get byes
    const players11 = makePlayers(11);
    const { bracketSize, byeCount, slots } = placeParticipantsIntoSeeds(players11);
    expect(bracketSize).toBe(16);
    expect(byeCount).toBe(5);

    const byeSeeds: number[] = [];
    for (let i = 0; i < slots.length; i += 2) {
      const a = slots[i];
      const b = slots[i + 1];
      if (a && !b) byeSeeds.push(a.seed);
      if (!a && b) byeSeeds.push(b.seed);
    }
    expect(byeSeeds.sort((x, y) => x - y)).toEqual([1, 2, 3, 4, 5]);
  });

  it('produces reproducible seeded draws and preserves locked players', () => {
    const players = makePlayers(8);
    players[0].locked = true; // @Player1 locked at index 0

    const d1 = drawParticipants(players, 'DRAW-ABCD', 'random');
    const d2 = drawParticipants(players, 'DRAW-ABCD', 'random');
    const d3 = drawParticipants(players, 'DRAW-WXYZ', 'random');

    expect(d1.map((p) => p.id)).toEqual(d2.map((p) => p.id));
    expect(d1[0].id).toBe('p-1');
    expect(d3[0].id).toBe('p-1');
    expect(createDrawSeedCode()).toMatch(/^DRAW-[A-Z2-9]{4}$/);
  });

  it.each([2, 3, 5, 7, 11, 31, 33, 64, 100])(
    'builds valid single elimination bracket & layout for %i players with a single champion path',
    (count) => {
      const state = makeState(makePlayers(count));
      expect(state.matches.length).toBeGreaterThanOrEqual(count - 1);

      const layout = layoutBracket(state, count > 16 ? 'compact' : 'comfortable');
      expect(layout.rects).toHaveLength(state.matches.length);
      expect(layout.connectors.length).toBe(state.matches.filter((m) => m.feedsInto).length);

      // Play through every ready match until a single champion emerges
      let cur = state;
      let safety = 0;
      while (!getChampionId(cur) && safety < 200) {
        const nextReady = cur.matches.find((m) => m.status === 'ready');
        expect(nextReady).toBeDefined();
        cur = applyMatchResult(cur, nextReady!.id, {
          winnerId: nextReady!.p1!,
          score1: 1,
          score2: 0,
        });
        safety += 1;
      }
      expect(getChampionId(cur)).not.toBeNull();
    },
  );

  it('auto-advances winners and cascade-clears dependent downstream matches on edit', () => {
    let state = makeState(makePlayers(4));
    const r0 = state.matches.filter((m) => m.round === 0);
    const finalM = state.matches.find((m) => m.round === 1)!;

    state = applyMatchResult(state, r0[0].id, { winnerId: r0[0].p1!, score1: 2, score2: 0 });
    state = applyMatchResult(state, r0[1].id, { winnerId: r0[1].p1!, score1: 2, score2: 1 });
    state = applyMatchResult(state, finalM.id, { winnerId: r0[0].p1!, score1: 2, score2: 0 });

    expect(getChampionId(state)).toBe(r0[0].p1);
    expect(countAffectedDownstream(state.matches, r0[0].id)).toBe(1);

    // Change r0[0] winner -> final should cascade-clear
    state = applyMatchResult(state, r0[0].id, { winnerId: r0[0].p2!, score1: 0, score2: 2 });
    const updatedFinal = state.matches.find((m) => m.id === finalM.id)!;
    expect(updatedFinal.status).toBe('ready');
    expect(updatedFinal.winnerId).toBeNull();
    expect(updatedFinal.p1).toBe(r0[0].p2);

    // Clear r0[0] -> final slot 1 becomes null
    state = clearMatchResult(state, r0[0].id);
    expect(state.matches.find((m) => m.id === finalM.id)!.p1).toBeNull();
  });
});

describe('double elimination, round robin, groups, and undo/redo', () => {
  it('routes winners and losers cleanly in double elimination including Grand Final reset', () => {
    let state = makeState(makePlayers(4), { format: 'double_elim', grandFinalReset: true });
    const w0m0 = state.matches.find((m) => m.id === 'de-w-r0-m0')!;
    const w0m1 = state.matches.find((m) => m.id === 'de-w-r0-m1')!;

    state = applyMatchResult(state, w0m0.id, { winnerId: w0m0.p1!, score1: 1, score2: 0 });
    state = applyMatchResult(state, w0m1.id, { winnerId: w0m1.p1!, score1: 1, score2: 0 });

    // Both W0 losers should now be in Losers R0
    const l0 = state.matches.find((m) => m.id === 'de-l-r0-m0')!;
    expect(l0.p1).toBe(w0m0.p2);
    expect(l0.p2).toBe(w0m1.p2);
    expect(l0.status).toBe('ready');

    // Play remaining matches, let Losers champ beat Winners champ in GF1 -> triggers GF2 reset
    const wFinal = state.matches.find((m) => m.id === 'de-w-r1-m0')!;
    state = applyMatchResult(state, wFinal.id, { winnerId: wFinal.p1!, score1: 1, score2: 0 });
    state = applyMatchResult(state, l0.id, { winnerId: l0.p1!, score1: 1, score2: 0 });
    const lFinal = state.matches.find((m) => m.id === 'de-l-r1-m0')!;
    state = applyMatchResult(state, lFinal.id, { winnerId: lFinal.p2!, score1: 0, score2: 1 });

    const gf1 = state.matches.find((m) => m.id === 'de-gf-m0')!;
    expect(gf1.status).toBe('ready');
    // Losers champ (p2) wins GF1 -> triggers reset GF2
    state = applyMatchResult(state, gf1.id, { winnerId: gf1.p2!, score1: 0, score2: 1 });
    expect(getChampionId(state)).toBeNull();
    const gf2 = state.matches.find((m) => m.id === 'de-gf-m1')!;
    expect(gf2.status).toBe('ready');
    state = applyMatchResult(state, gf2.id, { winnerId: gf2.p2!, score1: 0, score2: 1 });
    expect(getChampionId(state)).toBe(gf2.p2);
  });

  it('computes round robin standings with H2H and score differential tiebreakers', () => {
    const players = makePlayers(4);
    const settings = defaultSettings({ format: 'round_robin' });
    const matches = buildRoundRobin(players, settings);
    expect(matches).toHaveLength(6);

    let state = makeState(players, { format: 'round_robin' });
    // p1 beats p2 (2-0), p2 beats p3 (2-0), p1 beats p3 (2-1)
    for (const m of state.matches) {
      if (m.p1 === 'p-1' && m.p2 === 'p-2') {
        state = applyMatchResult(state, m.id, { winnerId: 'p-1', score1: 2, score2: 0 });
      } else if ((m.p1 === 'p-2' && m.p2 === 'p-3') || (m.p1 === 'p-3' && m.p2 === 'p-2')) {
        state = applyMatchResult(state, m.id, { winnerId: 'p-2', score1: 2, score2: 0 });
      }
    }
    const standings = computeStandings(players, state.matches);
    expect(standings[0].participantId).toBe('p-1');
    expect(standings[1].participantId).toBe('p-2');
  });

  it('builds balanced groups and advances top qualifiers to Stage 2 knockout', () => {
    const players = makePlayers(16);
    const settings = defaultSettings({ format: 'groups', groupSize: 4, groupAdvanceCount: 2 });
    const est = estimateGroupsMatches(16, 4, 2);
    expect(est.groupCount).toBe(4);
    expect(est.groupMatches).toBe(24);

    const { groups, matches } = buildGroupsStage(players, settings);
    expect(groups).toHaveLength(4);
    expect(matches).toHaveLength(24);

    const koMatches = buildKnockoutFromGroups(players, groups, matches, settings);
    expect(koMatches.length).toBe(7); // 8 qualifiers -> 7 matches
  });

  it('supports 50+ step undo/redo stack and URL share encode/decode round-trip', () => {
    let stack = createUndoStack(0, 60);
    for (let i = 1; i <= 55; i += 1) {
      stack = pushHistory(stack, i);
    }
    expect(stack.present).toBe(55);
    expect(canUndo(stack)).toBe(true);
    stack = undoHistory(stack);
    expect(stack.present).toBe(54);
    expect(canRedo(stack)).toBe(true);
    stack = redoHistory(stack);
    expect(stack.present).toBe(55);

    const state = makeState(makePlayers(8));
    const encoded = encodeShareHash(state);
    expect(encoded.ok).toBe(true);
    const decoded = decodeShareHash(encoded.hash);
    expect(decoded?.name).toBe(state.name);
    expect(decoded?.participants).toHaveLength(8);
    expect(decoded?.matches).toHaveLength(state.matches.length);
  });
});

describe('announcements and auto-split', () => {
  it('generates matchups, round winners + next round, champion, preserves @ mentions, and applies header/footer', () => {
    let state = makeState(makePlayers(4), {
      announcementHeader: 'Join Plato room: NB-01',
      announcementFooter: 'Report scores to @Dice',
    });

    const matchups = generateAnnouncement(state, 'matchups');
    expect(matchups).toContain('Join Plato room: NB-01');
    expect(matchups).toContain('Report scores to @Dice');
    expect(matchups).toContain('DRAW-7F3K');
    expect(matchups).toContain('@Player1');

    // Complete round 0
    const r0 = state.matches.filter((m) => m.round === 0);
    state = applyMatchResult(state, r0[0].id, { winnerId: r0[0].p1!, score1: 2, score2: 1 });
    state = applyMatchResult(state, r0[1].id, { winnerId: r0[1].p1!, score1: 2, score2: 0 });
    expect(isRoundComplete(state.matches, 'winners', 0)).toBe(true);

    const rWinners = generateAnnouncement(state, 'round_winners', { lane: 'winners', round: 0 });
    expect(rWinners).toContain('COMPLETE');
    expect(rWinners).toContain('NEXT:');
    expect(rWinners).toContain('FINALS');
    expect(rWinners).toContain('(2-1)');

    // Complete final
    const finalM = state.matches.find((m) => m.round === 1)!;
    state = applyMatchResult(state, finalM.id, { winnerId: finalM.p1!, score1: 2, score2: 0 });
    const champMsg = generateAnnouncement(state, 'champion');
    expect(champMsg).toContain('CHAMPION:');
    expect(champMsg).toContain('@Player1');
  });

  it('auto-splits 64-player matchup messages into parts <= 1,800 characters', () => {
    const state = makeState(makePlayers(64));
    const longMsg = generateAnnouncement(state, 'matchups');
    const parts = splitAnnouncement(longMsg, 1800);
    expect(parts.length).toBeGreaterThanOrEqual(1);
    for (const part of parts) {
      expect(part.length).toBeLessThanOrEqual(1800);
    }
    if (parts.length > 1) {
      expect(parts[0]).toMatch(/^\(1\/\d+\)/);
    }
  });
});
