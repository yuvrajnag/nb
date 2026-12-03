import { getChampionId } from './advance';
import { getElimRoundLabel } from './singleElim';
import type {
  BracketLayout,
  ConnectorLine,
  DensityMode,
  LaneHeaderLayout,
  Match,
  MatchRect,
  RoundHeaderLayout,
  TournamentState,
} from './types';

function elbowPath(x1: number, y1: number, x2: number, y2: number): string {
  const midX = Math.round((x1 + x2) / 2);
  return `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`;
}

/**
 * Single source of truth for bracket geometry & SVG elbow connector paths.
 * Computes exact {x, y, w, h} per match for Single Elim, Double Elim, and
 * Groups Stage-2 Knockout, up to 100 players (128 slots).
 */
export function layoutBracket(
  state: TournamentState,
  density: DensityMode = state.settings.density,
): BracketLayout {
  const cardW = density === 'compact' ? 210 : 256;
  const cardH = density === 'compact' ? 68 : 88;
  const byeH = density === 'compact' ? 42 : 52;
  const colGap = density === 'compact' ? 54 : 74;
  const rowGap = density === 'compact' ? 14 : 22;
  const padX = 36;
  const topHeaderH = 58;

  const rects: MatchRect[] = [];
  const rectById: Record<string, MatchRect> = {};
  const connectors: ConnectorLine[] = [];
  const roundHeaders: RoundHeaderLayout[] = [];
  const laneHeaders: LaneHeaderLayout[] = [];

  const winnerMatches = state.matches.filter((m) => m.lane === 'winners');
  const loserMatches = state.matches.filter((m) => m.lane === 'losers');
  const gfMatches = state.matches.filter((m) => m.lane === 'grand_final');
  const thirdMatch = state.matches.find((m) => m.lane === 'third_place') ?? null;

  if (winnerMatches.length === 0) {
    return {
      width: 600,
      height: 300,
      rects: [],
      rectById: {},
      connectors: [],
      roundHeaders: [],
      laneHeaders: [],
      championNode: null,
    };
  }

  const maxWRound = Math.max(...winnerMatches.map((m) => m.round));
  const totalWRounds = maxWRound + 1;

  // Group winners matches by round
  const wByRound: Match[][] = Array.from({ length: totalWRounds }, (_, r) =>
    winnerMatches
      .filter((m) => m.round === r)
      .sort((a, b) => a.index - b.index),
  );

  const hasLosers = loserMatches.length > 0;
  const winnersTopY = hasLosers ? topHeaderH + 28 : topHeaderH;

  if (hasLosers) {
    laneHeaders.push({
      lane: 'winners',
      label: 'WINNERS BRACKET',
      x: padX,
      y: 22,
    });
  }

  // Round 0 vertical placement
  const r0Matches = wByRound[0] ?? [];
  let cursorY = winnersTopY;
  const unitStep = cardH + rowGap;

  for (let i = 0; i < r0Matches.length; i += 1) {
    const m = r0Matches[i];
    const h = m.status === 'bye' ? byeH : cardH;
    const centerY = winnersTopY + i * unitStep + cardH / 2;
    const y = Math.round(centerY - h / 2);
    const rect: MatchRect = {
      matchId: m.id,
      lane: 'winners',
      round: 0,
      index: i,
      x: padX,
      y,
      w: cardW,
      h,
    };
    rects.push(rect);
    rectById[m.id] = rect;
    cursorY = Math.max(cursorY, y + h);
  }

  // Subsequent Winners rounds: center each match vertically between its two feeder rects
  for (let r = 1; r < totalWRounds; r += 1) {
    const colX = padX + r * (cardW + colGap);
    const list = wByRound[r];
    for (let i = 0; i < list.length; i += 1) {
      const m = list[i];
      const f1 = wByRound[r - 1][i * 2];
      const f2 = wByRound[r - 1][i * 2 + 1];
      const r1 = f1 ? rectById[f1.id] : undefined;
      const r2 = f2 ? rectById[f2.id] : undefined;
      let centerY = winnersTopY + i * unitStep * Math.pow(2, r) + cardH / 2;
      if (r1 && r2) {
        centerY = (r1.y + r1.h / 2 + r2.y + r2.h / 2) / 2;
      } else if (r1) {
        centerY = r1.y + r1.h / 2;
      }
      const y = Math.round(centerY - cardH / 2);
      const rect: MatchRect = {
        matchId: m.id,
        lane: 'winners',
        round: r,
        index: i,
        x: colX,
        y,
        w: cardW,
        h: cardH,
      };
      rects.push(rect);
      rectById[m.id] = rect;
      cursorY = Math.max(cursorY, y + cardH);
    }
  }

  // Winners Round Headers
  for (let r = 0; r < totalWRounds; r += 1) {
    const list = wByRound[r];
    const playable = list.filter((m) => m.status !== 'bye');
    const done = playable.filter((m) => m.status === 'done').length;
    const label = hasLosers
      ? r === totalWRounds - 1
        ? 'WINNERS FINAL'
        : `WINNERS R${r + 1}`
      : getElimRoundLabel(r, totalWRounds);

    roundHeaders.push({
      key: `winners-${r}`,
      lane: 'winners',
      round: r,
      label,
      x: padX + r * (cardW + colGap),
      y: hasLosers ? 44 : 16,
      w: cardW,
      total: playable.length,
      done,
    });
  }

  // Optional 3rd Place Match directly beneath the Single-Elim Final
  if (thirdMatch) {
    const finalRect = rectById[wByRound[totalWRounds - 1][0].id];
    const thirdY = Math.max(
      (finalRect ? finalRect.y + finalRect.h : winnersTopY) + 54,
      cursorY - cardH,
    );
    const rect: MatchRect = {
      matchId: thirdMatch.id,
      lane: 'third_place',
      round: thirdMatch.round,
      index: 0,
      x: finalRect ? finalRect.x : padX,
      y: Math.round(thirdY),
      w: cardW,
      h: cardH,
    };
    rects.push(rect);
    rectById[thirdMatch.id] = rect;
    laneHeaders.push({
      lane: 'third_place',
      label: '3RD PLACE MATCH',
      x: rect.x,
      y: rect.y - 24,
    });
    cursorY = Math.max(cursorY, rect.y + rect.h);
  }

  let maxRightX = padX + (totalWRounds - 1) * (cardW + colGap) + cardW;

  // Losers Bracket (Double Elimination) positioned cleanly below Winners Bracket
  let losersBottomY = cursorY;
  if (hasLosers) {
    const maxLRound = Math.max(...loserMatches.map((m) => m.round));
    const totalLRounds = maxLRound + 1;
    const lByRound: Match[][] = Array.from({ length: totalLRounds }, (_, r) =>
      loserMatches
        .filter((m) => m.round === r)
        .sort((a, b) => a.index - b.index),
    );

    const losersLaneY = cursorY + 78;
    const losersStartY = losersLaneY + 56;
    laneHeaders.push({
      lane: 'losers',
      label: 'LOSERS BRACKET',
      x: padX,
      y: losersLaneY,
    });

    for (let lr = 0; lr < totalLRounds; lr += 1) {
      const colX = padX + lr * (cardW + colGap);
      const list = lByRound[lr];
      const playable = list.filter((m) => m.status !== 'bye');
      const done = playable.filter((m) => m.status === 'done').length;

      roundHeaders.push({
        key: `losers-${lr}`,
        lane: 'losers',
        round: lr,
        label: lr === totalLRounds - 1 ? 'LOSERS FINAL' : `LOSERS R${lr + 1}`,
        x: colX,
        y: losersLaneY + 22,
        w: cardW,
        total: playable.length,
        done,
      });

      for (let i = 0; i < list.length; i += 1) {
        const m = list[i];
        const h = m.status === 'bye' ? byeH : cardH;
        let centerY: number;

        if (lr === 0) {
          centerY = losersStartY + i * unitStep + cardH / 2;
        } else if (lr % 2 === 1) {
          // Same match count as previous losers round: align horizontally with prev round
          const prevRect = lByRound[lr - 1][i]
            ? rectById[lByRound[lr - 1][i].id]
            : undefined;
          centerY = prevRect
            ? prevRect.y + prevRect.h / 2
            : losersStartY + i * unitStep + cardH / 2;
        } else {
          // Halves match count: center between two feeders from lr - 1
          const f1 = lByRound[lr - 1][i * 2];
          const f2 = lByRound[lr - 1][i * 2 + 1];
          const r1 = f1 ? rectById[f1.id] : undefined;
          const r2 = f2 ? rectById[f2.id] : undefined;
          if (r1 && r2) {
            centerY = (r1.y + r1.h / 2 + r2.y + r2.h / 2) / 2;
          } else if (r1) {
            centerY = r1.y + r1.h / 2;
          } else {
            centerY = losersStartY + i * unitStep + cardH / 2;
          }
        }

        const y = Math.round(centerY - h / 2);
        const rect: MatchRect = {
          matchId: m.id,
          lane: 'losers',
          round: lr,
          index: i,
          x: colX,
          y,
          w: cardW,
          h,
        };
        rects.push(rect);
        rectById[m.id] = rect;
        losersBottomY = Math.max(losersBottomY, y + h);
      }

      maxRightX = Math.max(maxRightX, colX + cardW);
    }

    // Grand Final column positioned to the right of both Winners & Losers
    if (gfMatches.length > 0) {
      const sortedGf = [...gfMatches].sort((a, b) => a.round - b.round);
      const gfColStart = maxRightX + colGap;
      const wFinalRect = rectById[wByRound[totalWRounds - 1][0].id];
      const lFinalRect = rectById[lByRound[totalLRounds - 1][0].id];
      const gfCenterY =
        wFinalRect && lFinalRect
          ? Math.round((wFinalRect.y + wFinalRect.h / 2 + lFinalRect.y + lFinalRect.h / 2) / 2)
          : Math.round(winnersTopY + cardH);

      laneHeaders.push({
        lane: 'grand_final',
        label: 'GRAND FINAL',
        x: gfColStart,
        y: 22,
      });

      sortedGf.forEach((m, idx) => {
        const colX = gfColStart + idx * (cardW + colGap);
        const rect: MatchRect = {
          matchId: m.id,
          lane: 'grand_final',
          round: m.round,
          index: 0,
          x: colX,
          y: Math.round(gfCenterY - cardH / 2),
          w: cardW,
          h: cardH,
        };
        rects.push(rect);
        rectById[m.id] = rect;
        roundHeaders.push({
          key: `gf-${m.round}`,
          lane: 'grand_final',
          round: m.round,
          label: m.isGrandFinalReset ? 'RESET FINAL' : 'GRAND FINAL',
          x: colX,
          y: 44,
          w: cardW,
          total: 1,
          done: m.status === 'done' ? 1 : 0,
        });
        maxRightX = Math.max(maxRightX, colX + cardW);
      });
    }
  }

  // Derive SVG elbow connector lines from exact match rects
  for (const m of state.matches) {
    if (!m.feedsInto) continue;
    const fromRect = rectById[m.id];
    const toRect = rectById[m.feedsInto.matchId];
    if (!fromRect || !toRect) continue;

    // For GF1 -> GF2 reset connector, only draw when GF2 is populated/active or reset enabled
    const x1 = fromRect.x + fromRect.w;
    const y1 = Math.round(fromRect.y + fromRect.h / 2);
    const x2 = toRect.x;
    const slotOffset = m.feedsInto.slot === 1 ? 0.34 : 0.66;
    const y2 = Math.round(toRect.y + toRect.h * slotOffset);

    connectors.push({
      id: `conn-${m.id}-${m.feedsInto.matchId}`,
      fromMatchId: m.id,
      toMatchId: m.feedsInto.matchId,
      lane: m.lane,
      path: elbowPath(x1, y1, x2, y2),
      active: Boolean(m.winnerId && (m.status === 'done' || m.status === 'bye')),
      winnerId: m.winnerId,
    });
  }

  // Champion trophy node at the right end of the Final / Grand Final
  const championId = getChampionId(state);
  let anchorMatch: Match | undefined;
  if (gfMatches.length > 0) {
    const gf2 = gfMatches.find((m) => m.isGrandFinalReset);
    const gf1 = gfMatches.find((m) => m.round === 0);
    anchorMatch = gf2 && gf2.p1 && gf2.p2 ? gf2 : (gf2 ?? gf1);
  } else {
    anchorMatch = wByRound[totalWRounds - 1]?.[0];
  }

  let championNode: BracketLayout['championNode'] = null;
  if (anchorMatch && rectById[anchorMatch.id]) {
    const fRect = rectById[anchorMatch.id];
    const champW = density === 'compact' ? 196 : 230;
    const champH = density === 'compact' ? 66 : 82;
    const champX = maxRightX + colGap;
    const champY = Math.round(fRect.y + fRect.h / 2 - champH / 2);
    championNode = {
      x: champX,
      y: champY,
      w: champW,
      h: champH,
      championId,
      connectorPath: elbowPath(
        fRect.x + fRect.w,
        Math.round(fRect.y + fRect.h / 2),
        champX,
        Math.round(champY + champH / 2),
      ),
    };
    maxRightX = champX + champW;
  }

  return {
    width: Math.max(680, maxRightX + padX),
    height: Math.max(360, losersBottomY + 56),
    rects,
    rectById,
    connectors,
    roundHeaders,
    laneHeaders,
    championNode,
  };
}
