import type { Participant } from './types';

export function nextPowerOfTwo(n: number): number {
  if (n <= 2) return 2;
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

/**
 * Generates standard balanced tournament bracket slot order for size N (power of 2).
 * Guarantees:
 * - Seed 1 & Seed 2 sit in opposite halves (can only meet in Final)
 * - Seeds 1..4 sit in 4 distinct quarters
 * - Pairings in Round 1 are always (seed, N + 1 - seed) so top seeds receive all BYEs
 *   when participant count < N.
 * Example for N=8: [1, 8, 4, 5, 2, 7, 3, 6]
 * Matchups: (1v8), (4v5), (2v7), (3v6)
 */
export function generateSeedOrder(bracketSize: number): number[] {
  if (bracketSize <= 1) return [1];
  let order = [1, 2];
  let currentSize = 2;

  while (currentSize < bracketSize) {
    currentSize *= 2;
    const next: number[] = [];
    for (const seed of order) {
      next.push(seed, currentSize + 1 - seed);
    }
    order = next;
  }

  return order;
}

/**
 * Maps ordered participants (index 0 = seed 1) into standard bracket slots.
 * Any slot whose seed exceeds `participants.length` becomes `null` (BYE),
 * ensuring top seeds automatically receive the BYEs.
 */
export function placeParticipantsIntoSeeds(
  participants: Participant[],
): { bracketSize: number; slots: Array<Participant | null>; byeCount: number } {
  const count = Math.max(2, participants.length);
  const bracketSize = nextPowerOfTwo(count);
  const seedOrder = generateSeedOrder(bracketSize);
  const slots: Array<Participant | null> = seedOrder.map((seedNum) => {
    return participants[seedNum - 1] ?? null;
  });
  const byeCount = bracketSize - participants.length;
  return { bracketSize, slots, byeCount };
}
