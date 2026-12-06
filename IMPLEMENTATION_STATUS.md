# NOVA BLAZE — Implementation Status & Launch Readiness

## Completed & Verified in Codebase
- [x] **Intro Gate Copy & Design**: Non-repetitive copy (`THE PLATO COMMUNITY EXPERIENCE`, `ENTER THE ARENA`, `SIGN IN WITH GOOGLE`, `CREATE ACCOUNT`, `BUILT FOR PLAYERS. POWERED BY ZENO.`), removed fabricated online/member counts.
- [x] **Default Watcher Identity**: Unlinked users strictly render `UNKNOWN`, `WATCHER`, `LVL ∞` (`level: null`), `0` Coins, `0` Pips, `Unranked`; removed hardcoded `YUV`, `OWNER`, level `24`, `72%`, and `1,500` coins.
- [x] **Create Account Triggers**: Mobile bottom-right chamfered HUD pocket (`CREATE ACCOUNT` / `MANAGE ACCOUNT`), desktop header chamfered button, and Intro Gate secondary action.
- [x] **6-Stage Plato Registration Modal**: Strict HTTPS/host validation, authorized resolver call with honest manual-verification fallback (zero fake profile resolution), Zeno ranking preview, Google confirmation, and single-use `/verify <challenge>` generation.
- [x] **Dual-Currency Wallet & Secure Claims**: Coins + Pips starting at `0 / 0`, claim status transitions (`CLAIM_REQUESTED`, never auto-delivered client-side), removed `forcedIndex` spin manipulation and production role-preview.
- [x] **Supabase PostgreSQL Schema & RLS (`supabase/migrations/20261206000001_initial_schema.sql`)**: All 31 tables, default-deny RLS policies, and transactional RPCs.
- [x] **Edge Function Contracts**: SSRF-hardened `resolve-plato-link` and HMAC-verified `zeno-verify-webhook`.
- [x] **Admin Dashboard (`/admin`), Legal Pages (`/privacy`, `/terms`), Shared Spectator Routes (`/bracket/:slug`, `/spin/:slug`, `/:slug`), `403`/`404` Status Views**.
- [x] **Deployment & CI**: `.env.example`, `vercel.json` (CSP/HSTS/SPA rewrites), `.github/workflows/ci.yml`, `scripts/import-dice-winners.mjs`, and full documentation suite.

## Remaining Launch Blockers (Require User Configuration)
1. **Supabase Project URL (`VITE_SUPABASE_URL`)**: Not yet provided — required to activate live Supabase Auth PKCE, PostgreSQL queries, Storage, and Realtime.
2. **Secret Rotation**: Database password and `sb_secret_*` key shared in chat must be rotated in Supabase before public launch.
3. **Run SQL Migration & Deploy Edge Functions**: Execute `20261206000001_initial_schema.sql` in Supabase and configure Google OAuth Callback URL.
4. **Zeno 2.0 Bot Webhook Wiring**: Configure your Zeno bot to POST signed `/verify` events to `zeno-verify-webhook` and leaderboard updates to `leaderboard_entries`.
