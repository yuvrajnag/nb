#!/usr/bin/env node
/**
 * Production-safe historical importer for verified Dice Bday Bash winners.
 * Reads records from src/data/diceBdayBash.ts and outputs idempotent SQL or
 * upserts via SUPABASE_SERVICE_ROLE_KEY (server-side only; never browser).
 *
 * IMPORTANT: Authoritative currency is PIPS (integer). Coin equivalents
 * (1 Pip = 100 Coins) are NEVER double-credited.
 */
import fs from 'node:fs';
import path from 'node:path';

const sourcePath = path.resolve(process.cwd(), 'src/data/diceBdayBash.ts');
const content = fs.readFileSync(sourcePath, 'utf8');

// Extract tuples [rank, "@handle", pips, "eventNote"]
const rowRegex = /\[\s*(\d+)\s*,\s*'([^']+)'\s*,\s*(\d+)\s*,\s*'([^']*)'\s*\]/g;
const rows = [];
let match;
while ((match = rowRegex.exec(content)) !== null) {
  const rank = Number(match[1]);
  const handle = match[2].trim();
  const pips = Number(match[3]);
  const note = match[4].trim();
  const normalized = handle.replace(/^@/, '').toLowerCase();
  const importKey = `dice-bday-2026:${rank}:${normalized}`;
  rows.push({ rank, handle, normalized, pips, note, importKey });
}

if (rows.length === 0) {
  console.log('No tuple rows matched; inspect src/data/diceBdayBash.ts format before running live import.');
  process.exit(0);
}

console.log(`Parsed ${rows.length} historical winner records (authoritative currency: PIPS, no Coin double-credit).`);
console.log('Dry-run SQL preview (first 3 rows):');
for (const r of rows.slice(0, 3)) {
  console.log(
    `INSERT INTO public.event_winners (event_slug, source_import_key, winner_handle, winner_handle_normalized, placement_label, reward_amount, reward_currency, reconciliation_status) ` +
      `VALUES ('dice-bday', '${r.importKey}', '${r.handle.replace(/'/g, "''")}', '${r.normalized}', '#${r.rank}', ${r.pips}, 'PIPS', 'PENDING_RECONCILIATION') ON CONFLICT (source_import_key) DO NOTHING;`,
  );
}
