import type { DuplicateInfo, ParseResult, Participant } from './types';

export const MIN_PARTICIPANTS = 2;
export const MAX_PARTICIPANTS = 100;
export const MAX_NAME_LENGTH = 24;

export interface ParseOptions {
  splitOnSpaces?: boolean;
}

export function normalizeDuplicateKey(name: string): string {
  return name.trim().replace(/^@+/, '').toLowerCase();
}

function cleanToken(rawToken: string): {
  name: string;
  pinnedSeed?: number;
  groupTag?: string;
} | null {
  let token = rawToken.trim();
  if (!token) return null;

  let pinnedSeed: number | undefined;
  let groupTag: string | undefined;

  // Strip surrounding quotes or outer parens/brackets only if balanced at start & end
  token = token.replace(/^["'`]+|["'`]+$/g, '').trim();

  // Extract optional leading numbered list marker: "1. Name", "2) Name", "#3 Name"
  const leadingNum = token.match(/^#?(\d{1,3})\s*[.)\-:]\s+(.+)$/);
  if (leadingNum) {
    const num = Number.parseInt(leadingNum[1], 10);
    if (num >= 1 && num <= MAX_PARTICIPANTS) {
      pinnedSeed = num;
    }
    token = leadingNum[2].trim();
  } else {
    const hashSeedPrefix = token.match(/^#(\d{1,3})\s+(.+)$/);
    if (hashSeedPrefix) {
      const num = Number.parseInt(hashSeedPrefix[1], 10);
      if (num >= 1 && num <= MAX_PARTICIPANTS) {
        pinnedSeed = num;
      }
      token = hashSeedPrefix[2].trim();
    }
  }

  // Strip leading bullet markers (-, •, *, –)
  token = token.replace(/^[-•*–—]+\s+/, '').trim();

  // Extract optional trailing group tag: "Name [A]"
  const groupMatch = token.match(/^(.+?)\s*\[([A-Za-z0-9_-]{1,12})\]\s*$/);
  if (groupMatch) {
    token = groupMatch[1].trim();
    groupTag = groupMatch[2].toUpperCase();
  }

  // Extract optional trailing seed syntax: "Name #3"
  const trailingSeed = token.match(/^(.+?)\s+#(\d{1,3})\s*$/);
  if (trailingSeed) {
    const num = Number.parseInt(trailingSeed[2], 10);
    if (num >= 1 && num <= MAX_PARTICIPANTS) {
      pinnedSeed = num;
    }
    token = trailingSeed[1].trim();
  }

  // Strip remaining stray surrounding quotes/brackets
  token = token.replace(/^["'`([{]+|["'`)\]}]+$/g, '').trim();
  // Collapse internal whitespace
  token = token.replace(/\s+/g, ' ').trim();

  if (!token) return null;
  return { name: token, pinnedSeed, groupTag };
}

/**
 * Splits a single chunk on `@` ONLY when `@` is at index 0 or preceded by whitespace,
 * keeping `@` attached to the name. Mid-word `@` (e.g. me@mail.com or @b@c) is NOT split.
 * Also splits on inline " - " dash separators when flanked by spaces (e.g. "HawtShot - diviii").
 */
function splitChunkSmart(chunk: string, splitOnSpaces: boolean): string[] {
  const trimmed = chunk.trim();
  if (!trimmed) return [];

  // Split on inline " - " or " – " (flanked by whitespace) first
  const dashParts = trimmed.split(/\s+[-–—]\s+/);
  const results: string[] = [];

  for (const part of dashParts) {
    const p = part.trim();
    if (!p) continue;

    // Split on `@` preceded by whitespace (lookahead keeps `@` attached!)
    // Matches whitespace followed by `@` followed by a non-whitespace char
    const atParts = p.split(/\s+(?=@\S)/);
    for (const piece of atParts) {
      const cleaned = piece.trim();
      if (!cleaned) continue;

      // Also handle case like "@Sarlix @zuriah kithv" where a space-separated token follows an @mention
      if (atParts.length > 1 && cleaned.startsWith('@') && cleaned.includes(' ')) {
        // Keep trailing "#3" or "[A]" with the mention, otherwise split stray space tokens
        const m = cleaned.match(/^(@\S+(?:\s+#\d{1,3})?(?:\s+\[[A-Za-z0-9_-]{1,12}\])?)(?:\s+(.+))?$/);
        if (m) {
          results.push(m[1].trim());
          if (m[2]) {
            results.push(...m[2].trim().split(/\s+/));
          }
          continue;
        }
      }

      if (splitOnSpaces) {
        results.push(...cleaned.split(/\s+/));
      } else {
        results.push(cleaned);
      }
    }
  }

  return results;
}

export function parseParticipants(
  raw: string,
  options: ParseOptions = {},
): ParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      names: [],
      duplicates: [],
      overLimit: [],
      warnings: [],
      canSplitOnSpaces: false,
    };
  }

  const hasHardSeparators = /[\n\r,;\t|]/.test(trimmed);
  const hasLeadingAt = /(?:^|\s)@\S/.test(trimmed);
  const hasSpaces = /\s+/.test(trimmed);

  // Offer the "Split on spaces" toggle ONLY when single-line with spaces, no commas/newlines, and no @ mentions
  const canSplitOnSpaces = !hasHardSeparators && !hasLeadingAt && hasSpaces;
  const shouldSplitSpaces = Boolean(options.splitOnSpaces && canSplitOnSpaces);

  // Primary split on commas, semicolons, newlines, tabs, pipes
  const primaryChunks = trimmed.split(/[\n\r,;\t|]+/);
  const rawTokens: string[] = [];

  for (const chunk of primaryChunks) {
    rawTokens.push(...splitChunkSmart(chunk, shouldSplitSpaces));
  }

  const parsed: Array<{ name: string; pinnedSeed?: number; groupTag?: string }> = [];
  for (const tok of rawTokens) {
    const cleaned = cleanToken(tok);
    if (cleaned) {
      parsed.push(cleaned);
    }
  }

  const warnings: string[] = [];
  const keptRaw = parsed.slice(0, MAX_PARTICIPANTS);
  const overRaw = parsed.slice(MAX_PARTICIPANTS);

  if (overRaw.length > 0) {
    warnings.push(
      `${overRaw.length} ${overRaw.length === 1 ? 'name' : 'names'} over the limit (${MAX_PARTICIPANTS}) ${overRaw.length === 1 ? 'was' : 'were'} not added.`,
    );
  }

  // Build Participant objects
  const keyToIndices = new Map<string, number[]>();
  const names: Participant[] = keptRaw.map((item, idx) => {
    const key = normalizeDuplicateKey(item.name);
    const list = keyToIndices.get(key) ?? [];
    list.push(idx);
    keyToIndices.set(key, list);

    return {
      id: `p-${idx + 1}-${key.replace(/[^a-z0-9]/g, '').slice(0, 8) || 'x'}`,
      name: item.name,
      seed: idx + 1,
      pinnedSeed: item.pinnedSeed,
      groupTag: item.groupTag,
    };
  });

  // Apply explicit pinned seeds cleanly without losing any player
  const pinnedEntries = names.filter((p) => p.pinnedSeed !== undefined);
  if (pinnedEntries.length > 0) {
    const total = names.length;
    const placed: Array<Participant | null> = new Array(total).fill(null);
    const overflow: Participant[] = [];

    for (const p of pinnedEntries) {
      const targetIdx = Math.min(total - 1, Math.max(0, (p.pinnedSeed ?? 1) - 1));
      if (!placed[targetIdx]) {
        placed[targetIdx] = p;
      } else {
        overflow.push(p);
      }
    }

    const unpinned = names.filter((p) => p.pinnedSeed === undefined);
    const remaining = [...overflow, ...unpinned];
    let cursor = 0;
    for (let i = 0; i < total; i += 1) {
      if (!placed[i] && cursor < remaining.length) {
        placed[i] = remaining[cursor];
        cursor += 1;
      }
    }

    names.splice(
      0,
      names.length,
      ...placed
        .filter((p): p is Participant => p !== null)
        .map((p, idx) => ({ ...p, seed: idx + 1 })),
    );
  }

  // Recompute duplicate map after any seed reordering
  const finalKeyMap = new Map<string, number[]>();
  names.forEach((p, idx) => {
    const k = normalizeDuplicateKey(p.name);
    const arr = finalKeyMap.get(k) ?? [];
    arr.push(idx);
    finalKeyMap.set(k, arr);
  });

  const duplicates: DuplicateInfo[] = [];
  for (const [k, indices] of finalKeyMap.entries()) {
    if (indices.length > 1) {
      duplicates.push({
        normalizedKey: k,
        indices,
        sampleName: names[indices[0]].name,
      });
      for (const i of indices) {
        names[i] = { ...names[i], isDuplicate: true };
      }
    }
  }

  if (duplicates.length > 0) {
    const extraCount = duplicates.reduce((acc, d) => acc + (d.indices.length - 1), 0);
    warnings.push(
      `${extraCount} ${extraCount === 1 ? 'duplicate' : 'duplicates'} detected.`,
    );
  }

  const overLimit: Participant[] = overRaw.map((item, idx) => ({
    id: `over-${idx + 1}`,
    name: item.name,
    seed: MAX_PARTICIPANTS + idx + 1,
    overLimit: true,
  }));

  return {
    names,
    duplicates,
    overLimit,
    warnings,
    canSplitOnSpaces,
  };
}

/** Removes duplicate entries keeping the first occurrence */
export function removeDuplicateParticipants(participants: Participant[]): Participant[] {
  const seen = new Set<string>();
  const unique: Participant[] = [];
  for (const p of participants) {
    const key = normalizeDuplicateKey(p.name);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push({ ...p, isDuplicate: false });
  }
  return unique.map((p, i) => ({ ...p, seed: i + 1 }));
}

/** Keeps all participants by suffixing duplicates ("Sarlix 2", "Sarlix 3") */
export function disambiguateDuplicateParticipants(
  participants: Participant[],
): Participant[] {
  const counts = new Map<string, number>();
  return participants.map((p, i) => {
    const key = normalizeDuplicateKey(p.name);
    const nextCount = (counts.get(key) ?? 0) + 1;
    counts.set(key, nextCount);
    const name = nextCount === 1 ? p.name : `${p.name} ${nextCount}`;
    return {
      ...p,
      id: nextCount === 1 ? p.id : `${p.id}-${nextCount}`,
      name,
      seed: i + 1,
      isDuplicate: false,
    };
  });
}

export function truncateDisplayName(name: string, maxLen = MAX_NAME_LENGTH): string {
  const chars = Array.from(name);
  if (chars.length <= maxLen) return name;
  return `${chars.slice(0, maxLen - 1).join('')}…`;
}
