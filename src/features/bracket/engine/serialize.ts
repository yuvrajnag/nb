import type { TournamentState } from './types';

export const STORAGE_KEY = 'nova.bracket.v1';
export const MAX_SHARE_URL_LENGTH = 7500;

export interface StoredBracketsBundle {
  version: 1;
  activeId: string;
  tournaments: TournamentState[];
}

export function loadStoredBrackets(): StoredBracketsBundle | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredBracketsBundle>;
    if (
      parsed &&
      parsed.version === 1 &&
      Array.isArray(parsed.tournaments) &&
      parsed.tournaments.length > 0 &&
      typeof parsed.activeId === 'string'
    ) {
      return parsed as StoredBracketsBundle;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredBrackets(bundle: StoredBracketsBundle): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bundle));
    return true;
  } catch {
    return false;
  }
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Encodes a compact read-only snapshot of a tournament into a URL hash string.
 * Strips verbose activity logs to keep links short; returns { ok: false } if over safe limit.
 */
export function encodeShareHash(state: TournamentState): {
  ok: boolean;
  hash: string;
  tooLong: boolean;
} {
  try {
    const compact = {
      v: 1,
      n: state.name,
      g: state.game,
      s: state.started ? 1 : 0,
      d: state.drawSeedCode,
      k: state.knockoutStarted ? 1 : 0,
      st: state.settings,
      p: state.participants.map((p) => [p.id, p.name, p.seed]),
      gr: state.groups.map((g) => [g.id, g.name, g.participantIds]),
      m: state.matches.map((m) => [
        m.id,
        m.lane,
        m.round,
        m.index,
        m.matchNumber,
        m.p1,
        m.p2,
        m.score1,
        m.score2,
        m.bestOf,
        m.winnerId,
        m.loserId,
        m.status,
        m.feedsInto ? [m.feedsInto.matchId, m.feedsInto.slot] : null,
        m.loserFeedsInto ? [m.loserFeedsInto.matchId, m.loserFeedsInto.slot] : null,
        m.groupId ?? null,
        m.isGrandFinalReset ? 1 : 0,
        m.outcomeNote ?? null,
      ]),
    };

    const encoded = toBase64Url(JSON.stringify(compact));
    const hash = `#share=${encoded}`;
    if (hash.length > MAX_SHARE_URL_LENGTH) {
      return { ok: false, hash: '', tooLong: true };
    }
    return { ok: true, hash, tooLong: false };
  } catch {
    return { ok: false, hash: '', tooLong: false };
  }
}

export function decodeShareHash(hash: string): TournamentState | null {
  if (!hash || !hash.startsWith('#share=')) return null;
  try {
    const payload = hash.slice('#share='.length);
    const json = JSON.parse(fromBase64Url(payload));
    if (!json || json.v !== 1 || !Array.isArray(json.p) || !Array.isArray(json.m)) {
      return null;
    }

    return {
      id: `shared-${Date.now()}`,
      name: String(json.n || 'Shared Bracket'),
      game: String(json.g || 'Plato'),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      started: Boolean(json.s),
      drawSeedCode: String(json.d || 'DRAW-VIEW'),
      knockoutStarted: Boolean(json.k),
      settings: json.st,
      participants: json.p.map((tuple: [string, string, number]) => ({
        id: tuple[0],
        name: tuple[1],
        seed: tuple[2],
      })),
      groups: Array.isArray(json.gr)
        ? json.gr.map((g: [string, string, string[]]) => ({
            id: g[0],
            name: g[1],
            participantIds: g[2],
          }))
        : [],
      matches: json.m.map((t: unknown[]) => ({
        id: t[0],
        lane: t[1],
        round: t[2],
        index: t[3],
        matchNumber: t[4],
        p1: t[5],
        p2: t[6],
        score1: t[7],
        score2: t[8],
        bestOf: t[9],
        winnerId: t[10],
        loserId: t[11],
        status: t[12],
        feedsInto: t[13]
          ? { matchId: (t[13] as [string, 1 | 2])[0], slot: (t[13] as [string, 1 | 2])[1] }
          : undefined,
        loserFeedsInto: t[14]
          ? { matchId: (t[14] as [string, 1 | 2])[0], slot: (t[14] as [string, 1 | 2])[1] }
          : undefined,
        groupId: (t[15] as string | null) ?? undefined,
        isGrandFinalReset: Boolean(t[16]),
        outcomeNote: (t[17] as TournamentState['matches'][number]['outcomeNote'] | null) ?? undefined,
      })),
      activityLog: [],
    };
  } catch {
    return null;
  }
}

export function exportTournamentJson(state: TournamentState): string {
  return JSON.stringify({ novaBracketExport: 1, tournament: state }, null, 2);
}

export function importTournamentJson(raw: string): TournamentState | null {
  try {
    const parsed = JSON.parse(raw);
    const candidate = parsed?.tournament ?? parsed;
    if (
      candidate &&
      typeof candidate.name === 'string' &&
      Array.isArray(candidate.participants) &&
      Array.isArray(candidate.matches) &&
      candidate.settings
    ) {
      return {
        ...candidate,
        id: `imp-${Date.now()}`,
        updatedAt: Date.now(),
      } as TournamentState;
    }
    return null;
  } catch {
    return null;
  }
}
