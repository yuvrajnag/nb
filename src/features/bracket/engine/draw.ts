import type { DrawMode, Participant } from './types';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Generates a human-readable draw seed code like "DRAW-7F3K" */
export function createDrawSeedCode(rng: () => number = Math.random): string {
  let out = '';
  for (let i = 0; i < 4; i += 1) {
    out += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)];
  }
  return `DRAW-${out}`;
}

/** Deterministic PRNG (Mulberry32) seeded from any string code */
export function createSeededRng(seedCode: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedCode.length; i += 1) {
    h ^= seedCode.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Performs a fair, reproducible draw respecting:
 * - drawMode ('random' | 'as_entered' | 'manual')
 * - locked participants (stay pinned at their current seed slot on Re-draw!)
 * - optional groupTag avoidance (tries not to pair same-tag players in Round 1)
 */
export function drawParticipants(
  participants: Participant[],
  seedCode: string,
  mode: DrawMode = 'random',
): Participant[] {
  if (participants.length <= 1) {
    return participants.map((p, idx) => ({ ...p, seed: idx + 1 }));
  }

  if (mode === 'as_entered' || mode === 'manual') {
    return participants.map((p, idx) => ({ ...p, seed: idx + 1 }));
  }

  const rng = createSeededRng(seedCode);
  const result: Array<Participant | null> = new Array(participants.length).fill(null);
  const unlocked: Participant[] = [];

  // Keep locked players at their exact positions
  participants.forEach((p, idx) => {
    if (p.locked) {
      result[idx] = { ...p };
    } else {
      unlocked.push({ ...p });
    }
  });

  // Fisher-Yates shuffle on unlocked players
  for (let i = unlocked.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [unlocked[i], unlocked[j]] = [unlocked[j], unlocked[i]];
  }

  // Fill empty slots
  let uIdx = 0;
  for (let i = 0; i < result.length; i += 1) {
    if (!result[i]) {
      result[i] = unlocked[uIdx];
      uIdx += 1;
    }
  }

  const ordered = result.filter((p): p is Participant => p !== null);

  // Best-effort pass to avoid pairing identical groupTag in adjacent Round-1 matchups
  const hasGroupTags = ordered.some((p) => Boolean(p.groupTag));
  if (hasGroupTags && ordered.length >= 4) {
    for (let i = 0; i < ordered.length - 1; i += 2) {
      const a = ordered[i];
      const b = ordered[i + 1];
      if (a.groupTag && a.groupTag === b.groupTag && !b.locked) {
        // Find a swap partner in another matchup with a different tag
        for (let k = i + 2; k < ordered.length; k += 1) {
          const cand = ordered[k];
          if (!cand.locked && cand.groupTag !== a.groupTag) {
            ordered[i + 1] = cand;
            ordered[k] = b;
            break;
          }
        }
      }
    }
  }

  return ordered.map((p, idx) => ({ ...p, seed: idx + 1 }));
}
