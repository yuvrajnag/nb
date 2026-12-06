# NOVA BLAZE — System Architecture

## 1. Frontend Layer (React 18 + TypeScript + Vite)
- **Entry Gate (`src/pages/IntroGatePage.tsx`)**: Gates application routes behind Google OAuth (`SIGN IN WITH GOOGLE` + `CREATE ACCOUNT`), while keeping legal pages (`/privacy`, `/terms`) and public shared spectator links (`/bracket/:slug`, `/spin/:slug`) directly accessible.
- **Auth Context (`src/context/AuthContext.tsx`)**:
  - Uses Supabase Auth PKCE (`flowType: 'pkce'`) when `VITE_SUPABASE_URL` is configured.
  - Enforces the default **Watcher** identity (`UNKNOWN`, `WATCHER`, `level: null` rendered as `∞`, `0` Coins, `0` Pips, `Unranked`, `UNLINKED`) until a verified Plato binding exists in `plato_identities`.
  - Never displays Google display name, Google email, or Google profile picture publicly.
- **Service Boundary (`src/services/arenaService.ts`)**:
  - Automatically instantiates `SupabaseArenaService` when `VITE_SUPABASE_URL` is configured, separating public community queries from private authenticated user entitlements/submissions.
  - `MockArenaService` is strictly isolated for unit tests and unconfigured local previews.

## 2. Backend & Data Layer (Supabase PostgreSQL + Edge Functions)
- **Migrations (`supabase/migrations/20261206000001_initial_schema.sql`)**: Full schema with default-deny RLS and transactional `SECURITY DEFINER` RPCs for claims, event capacity, slug reservation, and CSPRNG server spins.
- **Edge Functions**:
  - `supabase/functions/resolve-plato-link/index.ts` — SSRF-hardened Plato URL validator & authorized resolver contract.
  - `supabase/functions/zeno-verify-webhook/index.ts` — HMAC-SHA256 + timestamp replay-protected Zeno `/verify <challenge>` webhook contract.

## 3. Live Spectator Sharing
- Centralized `shared_resources` slug registry enforces reserved routes (`/home`, `/about`, `/zeno`, `/rules`, `/events`, `/bracket`, `/spin`, `/admin`, `/auth`, etc.) and unique slugs (`/:slug`, `/bracket/:slug`, `/spin/:slug`).
- Creator-only mutations enforced via RLS (`auth.uid() = creator_id`); viewers subscribe via Supabase Realtime in read-only spectator mode.
