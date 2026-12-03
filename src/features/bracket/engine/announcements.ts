import { getChampionId } from './advance';
import { computeStandings } from './roundRobin';
import { getElimRoundLabel } from './singleElim';
import type { CopyFormat, Match, MatchLane, TournamentState } from './types';

export type AnnouncementKind =
  | 'matchups'
  | 'round_matchups'
  | 'round_winners'
  | 'single_match'
  | 'ready_matches'
  | 'champion'
  | 'full_bracket'
  | 'player_list'
  | 'alive_status';

export interface AnnouncementOptions {
  format?: CopyFormat;
  lane?: MatchLane;
  round?: number;
  matchId?: string;
}

const KEYCAP_NUMS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

function numBadge(n: number, format: CopyFormat): string {
  if (format === 'chat' && n >= 1 && n <= 10) return KEYCAP_NUMS[n - 1];
  return `${n}.`;
}

function formatName(
  id: string | null,
  map: Map<string, string>,
  format: CopyFormat,
  bold = false,
): string {
  const raw = id ? (map.get(id) ?? 'TBD') : 'TBD';
  // Never escape or alter @ mentions
  if (bold && format === 'markdown') return `**${raw}**`;
  return raw;
}

function formatLabelForTournament(state: TournamentState): string {
  switch (state.settings.format) {
    case 'single_elim':
      return 'Single elimination';
    case 'double_elim':
      return 'Double elimination';
    case 'round_robin':
      return 'Round robin';
    case 'groups':
      return 'Groups + Knockout';
  }
}

function roundTitle(state: TournamentState, lane: MatchLane, round: number): string {
  if (lane === 'grand_final') return round === 1 ? 'GRAND FINAL RESET' : 'GRAND FINAL';
  if (lane === 'third_place') return '3RD PLACE MATCH';
  if (lane === 'group') return `ROUND ${round + 1}`;
  if (lane === 'losers') {
    const lMatches = state.matches.filter((m) => m.lane === 'losers');
    const maxL = lMatches.length > 0 ? Math.max(...lMatches.map((m) => m.round)) : 0;
    return round === maxL ? 'LOSERS FINAL' : `LOSERS ROUND ${round + 1}`;
  }
  const wMatches = state.matches.filter((m) => m.lane === 'winners');
  const totalW = wMatches.length > 0 ? Math.max(...wMatches.map((m) => m.round)) + 1 : 1;
  return state.settings.format === 'double_elim'
    ? round === totalW - 1
      ? 'WINNERS FINAL'
      : `WINNERS ROUND ${round + 1}`
    : getElimRoundLabel(round, totalW);
}

function wrapHeaderFooter(body: string, state: TournamentState): string {
  const parts: string[] = [];
  if (state.settings.announcementHeader.trim()) {
    parts.push(state.settings.announcementHeader.trim());
  }
  parts.push(body.trim());
  if (state.settings.announcementFooter.trim()) {
    parts.push(state.settings.announcementFooter.trim());
  }
  return parts.join('\n\n');
}

function matchScoreSuffix(m: Match): string {
  if (m.score1 > 0 || m.score2 > 0) {
    return ` (${m.score1}-${m.score2})`;
  }
  return '';
}

export function generateAnnouncement(
  state: TournamentState,
  kind: AnnouncementKind,
  options: AnnouncementOptions = {},
): string {
  const fmt = options.format ?? state.settings.copyFormat ?? 'chat';
  const nameMap = new Map(state.participants.map((p) => [p.id, p.name]));
  const isChat = fmt === 'chat';
  const isMd = fmt === 'markdown';
  const isCsv = fmt === 'csv';

  const h = (text: string) => (isMd ? `**${text}**` : text);

  if (kind === 'matchups') {
    const targetLane: MatchLane =
      state.settings.format === 'round_robin' || state.settings.format === 'groups'
        ? 'group'
        : 'winners';
    const r0 = state.matches
      .filter((m) => m.lane === targetLane && m.round === 0)
      .sort((a, b) => a.index - b.index);

    if (isCsv) {
      const rows = ['Match,Player 1,Player 2,Status'];
      r0.forEach((m, i) => {
        rows.push(
          `${i + 1},"${formatName(m.p1, nameMap, 'plain')}","${m.status === 'bye' ? 'BYE' : formatName(m.p2, nameMap, 'plain')}",${m.status}`,
        );
      });
      return wrapHeaderFooter(rows.join('\n'), state);
    }

    const lines: string[] = [
      `${isChat ? '🏆 ' : ''}${h(`${state.name} · ${state.game}`)}`,
      `${formatLabelForTournament(state)} · ${state.participants.length} players · Draw ${state.drawSeedCode}`,
      '',
      h(roundTitle(state, targetLane, 0)),
    ];

    r0.forEach((m, idx) => {
      const prefix = numBadge(idx + 1, fmt);
      if (m.status === 'bye') {
        const adv = formatName(m.winnerId ?? m.p1 ?? m.p2, nameMap, fmt, true);
        lines.push(`${prefix} ${adv} — BYE ${isChat ? '➜' : '->'} advances`);
      } else {
        const p1 = formatName(m.p1, nameMap, fmt);
        const p2 = formatName(m.p2, nameMap, fmt);
        lines.push(`${prefix} ${p1}  vs  ${p2}`);
      }
    });

    lines.push('');
    lines.push(isChat ? 'Good luck everyone! 🔥' : 'Good luck everyone!');
    return wrapHeaderFooter(lines.join('\n'), state);
  }

  if (kind === 'round_matchups') {
    const lane = options.lane ?? (state.settings.format === 'round_robin' ? 'group' : 'winners');
    const round = options.round ?? 0;
    const list = state.matches
      .filter((m) => m.lane === lane && m.round === round)
      .sort((a, b) => a.index - b.index);
    const label = roundTitle(state, lane, round);

    if (isCsv) {
      const rows = ['Match,Player 1,Player 2,Status'];
      list.forEach((m) => {
        rows.push(
          `${m.matchNumber},"${formatName(m.p1, nameMap, 'plain')}","${m.status === 'bye' ? 'BYE' : formatName(m.p2, nameMap, 'plain')}",${m.status}`,
        );
      });
      return wrapHeaderFooter(rows.join('\n'), state);
    }

    const lines: string[] = [
      `${isChat ? '📣 ' : ''}${h(`${label} · ${state.name}`)}`,
      '',
    ];
    list.forEach((m, idx) => {
      const prefix = numBadge(idx + 1, fmt);
      if (m.status === 'bye') {
        lines.push(
          `${prefix} ${formatName(m.winnerId, nameMap, fmt)} — BYE ${isChat ? '➜' : '->'} advances`,
        );
      } else {
        lines.push(
          `${prefix} ${formatName(m.p1, nameMap, fmt)}  vs  ${formatName(m.p2, nameMap, fmt)}`,
        );
      }
    });
    return wrapHeaderFooter(lines.join('\n'), state);
  }

  if (kind === 'round_winners') {
    const lane = options.lane ?? 'winners';
    const round = options.round ?? 0;
    const list = state.matches
      .filter((m) => m.lane === lane && m.round === round)
      .sort((a, b) => a.index - b.index);
    const label = roundTitle(state, lane, round);

    const winners: string[] = [];
    const lines: string[] = [
      `${isChat ? '✅ ' : ''}${h(`${label} COMPLETE · ${state.name}`)}`,
      h('Winners:'),
    ];

    for (const m of list) {
      if (m.status === 'bye' && m.winnerId) {
        winners.push(formatName(m.winnerId, nameMap, fmt));
        lines.push(`${formatName(m.winnerId, nameMap, fmt)} — BYE`);
      } else if (m.winnerId) {
        const w = formatName(m.winnerId, nameMap, fmt, true);
        const l = formatName(m.loserId, nameMap, fmt);
        winners.push(formatName(m.winnerId, nameMap, fmt));
        lines.push(`${w} ${isChat ? '✅ ' : ''}beat ${l}${matchScoreSuffix(m)}`);
      }
    }

    if (winners.length > 0) {
      lines.push('');
      lines.push(
        `${isChat ? '➡️ ' : 'Advancing: '}Advancing: ${winners.join(', ')} (${winners.length} ${winners.length === 1 ? 'player' : 'players'})`,
      );
    }

    // Bundle next round matchups right in the same message
    const nextRound = round + 1;
    const nextMatches = state.matches
      .filter((m) => m.lane === lane && m.round === nextRound)
      .sort((a, b) => a.index - b.index);

    if (nextMatches.length > 0) {
      const nextLabel = roundTitle(state, lane, nextRound);
      lines.push(`${isChat ? '⬇️ ' : ''}NEXT: ${h(nextLabel)}`);
      for (const nm of nextMatches) {
        lines.push(
          `${formatName(nm.p1, nameMap, fmt)} vs ${formatName(nm.p2, nameMap, fmt)}`,
        );
      }
    }

    return wrapHeaderFooter(lines.join('\n'), state);
  }

  if (kind === 'single_match') {
    const match = state.matches.find((m) => m.id === options.matchId);
    if (!match) return '';
    const rLabel = roundTitle(state, match.lane, match.round);
    const text = `${isChat ? '⚔️ ' : ''}${formatName(match.p1, nameMap, fmt, true)} vs ${formatName(match.p2, nameMap, fmt, true)} · ${rLabel} · Match ${match.matchNumber} · ${state.game}`;
    return wrapHeaderFooter(text, state);
  }

  if (kind === 'ready_matches') {
    const ready = state.matches.filter(
      (m) => (m.status === 'ready' || m.status === 'live') && m.p1 && m.p2,
    );
    if (ready.length === 0) {
      return wrapHeaderFooter('No ready matches right now.', state);
    }
    const pairs = ready.map(
      (m) => `${formatName(m.p1, nameMap, fmt)} vs ${formatName(m.p2, nameMap, fmt)}`,
    );
    const prefix = isChat ? '🔔 Ready now: ' : 'Ready now: ';
    return wrapHeaderFooter(`${prefix}${pairs.join(' | ')}`, state);
  }

  if (kind === 'champion') {
    const champId = getChampionId(state);
    const lines: string[] = [];

    if (state.settings.format === 'round_robin') {
      const standings = computeStandings(state.participants, state.matches);
      const top = standings[0];
      lines.push(
        `${isChat ? '👑 ' : ''}CHAMPION: ${h(top ? top.name : 'TBD')} · ${state.name}`,
      );
      standings.slice(0, 4).forEach((s, idx) => {
        lines.push(`${idx + 1}. ${s.name} (${s.wins}W-${s.losses}L)`);
      });
      return wrapHeaderFooter(lines.join('\n'), state);
    }

    const wMatches = state.matches.filter((m) => m.lane === 'winners');
    const maxW = wMatches.length > 0 ? Math.max(...wMatches.map((m) => m.round)) : 0;
    const finalMatch =
      state.settings.format === 'double_elim'
        ? (state.matches.find((m) => m.lane === 'grand_final' && m.isGrandFinalReset && m.status === 'done') ??
          state.matches.find((m) => m.lane === 'grand_final' && m.round === 0))
        : wMatches.find((m) => m.round === maxW);
    const runnerUpId = finalMatch?.loserId ?? null;
    const thirdMatch = state.matches.find((m) => m.lane === 'third_place');

    lines.push(
      `${isChat ? '👑 ' : ''}CHAMPION: ${formatName(champId, nameMap, fmt, true)}`,
    );
    lines.push(`${state.name} · ${state.game}`);
    lines.push('');
    lines.push(`1st: ${formatName(champId, nameMap, fmt, true)}`);
    if (runnerUpId) {
      lines.push(`2nd: ${formatName(runnerUpId, nameMap, fmt)}`);
    }
    if (thirdMatch?.winnerId) {
      lines.push(`3rd: ${formatName(thirdMatch.winnerId, nameMap, fmt)}`);
      if (thirdMatch.loserId) {
        lines.push(`4th: ${formatName(thirdMatch.loserId, nameMap, fmt)}`);
      }
    }
    return wrapHeaderFooter(lines.join('\n'), state);
  }

  if (kind === 'player_list') {
    if (isCsv) {
      const rows = ['Seed,Player'];
      state.participants.forEach((p) => rows.push(`${p.seed},"${p.name}"`));
      return wrapHeaderFooter(rows.join('\n'), state);
    }
    const lines = [
      `${isChat ? '👥 ' : ''}${h(`${state.name} · Players (${state.participants.length})`)}`,
      ...state.participants.map((p) => `${p.seed}. ${p.name}`),
    ];
    return wrapHeaderFooter(lines.join('\n'), state);
  }

  if (kind === 'alive_status') {
    const eliminated = new Set<string>();
    if (state.settings.format === 'single_elim' || state.settings.format === 'groups') {
      for (const m of state.matches) {
        if (m.lane === 'winners' && m.status === 'done' && m.loserId) {
          eliminated.add(m.loserId);
        }
      }
    } else if (state.settings.format === 'double_elim') {
      for (const m of state.matches) {
        if ((m.lane === 'losers' || m.lane === 'grand_final') && m.status === 'done' && m.loserId) {
          if (m.lane === 'grand_final' && m.round === 0 && m.winnerId === m.p2) continue; // reset
          eliminated.add(m.loserId);
        }
      }
    }
    const alive = state.participants.filter((p) => !eliminated.has(p.id));
    const out = state.participants.filter((p) => eliminated.has(p.id));
    const lines = [
      `${isChat ? '⏭ ' : ''}${h(`${state.name} · Status`)}`,
      `Still in: ${alive.length} · Out: ${out.length}`,
      `Alive: ${alive.map((p) => p.name).join(', ') || 'None'}`,
    ];
    return wrapHeaderFooter(lines.join('\n'), state);
  }

  // Default: 'full_bracket'
  if (isCsv) {
    const rows = ['Match,Lane,Round,Player 1,Score 1,Player 2,Score 2,Winner,Status'];
    for (const m of state.matches) {
      rows.push(
        `${m.matchNumber},${m.lane},${m.round + 1},"${formatName(m.p1, nameMap, 'plain')}",${m.score1},"${m.status === 'bye' ? 'BYE' : formatName(m.p2, nameMap, 'plain')}",${m.score2},"${formatName(m.winnerId, nameMap, 'plain')}",${m.status}`,
      );
    }
    return wrapHeaderFooter(rows.join('\n'), state);
  }

  const lines: string[] = [
    `${isChat ? '🗂 ' : ''}${h(`${state.name} · ${state.game}`)}`,
    `${formatLabelForTournament(state)} · ${state.participants.length} players · Draw ${state.drawSeedCode}`,
  ];
  const champ = getChampionId(state);
  if (champ) {
    lines.push(`${isChat ? '👑 ' : ''}CHAMPION: ${formatName(champ, nameMap, fmt, true)}`);
  }

  const groupKeys = new Map<string, Match[]>();
  for (const m of state.matches) {
    const k = `${m.lane}:${m.round}`;
    const list = groupKeys.get(k) ?? [];
    list.push(m);
    groupKeys.set(k, list);
  }

  const treeLines: string[] = [];
  for (const [key, list] of groupKeys.entries()) {
    const [laneStr, roundStr] = key.split(':');
    const lane = laneStr as MatchLane;
    const round = Number.parseInt(roundStr, 10);
    treeLines.push('');
    treeLines.push(`[${roundTitle(state, lane, round)}]`);
    for (const m of list.sort((a, b) => a.index - b.index)) {
      if (m.status === 'bye') {
        treeLines.push(`  M${m.matchNumber}: ${formatName(m.winnerId, nameMap, fmt)} (BYE)`);
      } else {
        const wNote = m.winnerId ? ` -> ${formatName(m.winnerId, nameMap, fmt)}` : '';
        treeLines.push(
          `  M${m.matchNumber}: ${formatName(m.p1, nameMap, fmt)} (${m.score1}) vs (${m.score2}) ${formatName(m.p2, nameMap, fmt)}${wNote}`,
        );
      }
    }
  }

  if (isMd) {
    lines.push('```');
    lines.push(...treeLines.filter((l, idx) => !(idx === 0 && l === '')));
    lines.push('```');
  } else {
    lines.push(...treeLines);
  }

  return wrapHeaderFooter(lines.join('\n'), state);
}

/**
 * Auto-splits long messages (e.g. 64-player matchups) into chunks <= maxChars
 * (default 1,800 to sit safely beneath Discord's 2,000-char limit), labelled "(1/3)".
 */
export function splitAnnouncement(text: string, maxChars = 1800): string[] {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return [trimmed];

  const lines = trimmed.split('\n');
  const rawChunks: string[] = [];
  let current = '';
  const reserve = 12; // room for "\n(10/10)"
  const limit = Math.max(80, maxChars - reserve);

  for (const line of lines) {
    const candidate = current ? `${current}\n${line}` : line;
    if (candidate.length <= limit) {
      current = candidate;
    } else {
      if (current) rawChunks.push(current);
      if (line.length <= limit) {
        current = line;
      } else {
        // Hard-wrap an exceptionally long single line
        let rem = line;
        while (rem.length > limit) {
          rawChunks.push(rem.slice(0, limit));
          rem = rem.slice(limit);
        }
        current = rem;
      }
    }
  }
  if (current) rawChunks.push(current);

  const total = rawChunks.length;
  return rawChunks.map((chunk, idx) => `(${idx + 1}/${total})\n${chunk}`);
}
