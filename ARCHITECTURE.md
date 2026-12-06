# NOVA BLAZE — System Architecture (V3)

## High-Level Topology
- **Frontend SPA:** React 18 + TypeScript + Vite + CSS Modules + React Router v6, preserving the NOVA BLAZE blue sci-fi HUD, metallic chamfered frames, `ZenoHeadEmblem` mascot, Bracket Engine, Spin Wheel, and `1254×1254` Frame Studio.
- **Backend & Persistence:** Supabase PostgreSQL with default-deny RLS, transactional PL/pgSQL RPCs, Supabase Auth (PKCE Google OAuth), Supabase Realtime (live spectator sync), and Supabase Storage (`media`, `contest-entries`).
- **Serverless Edge Functions (Deno):**
  - `supabase/functions/resolve-plato-link/index.ts` — SSRF-hardened OpenGraph resolver for `https://platoapp.com/link/...` friend links; persists `LINKED` status without falsely marking accounts `VERIFIED`.
  - `supabase/functions/zeno-verify-webhook/index.ts` — HMAC-SHA256 authenticated webhook with 120s replay protection and atomic challenge consumption to upgrade verified Plato ownership to `VERIFIED`.

## Service & Context Isolation
- **`AuthContext.tsx`:** Real Supabase PKCE session hydration, server-verified `isAdmin` via `is_super_admin()` RPC (independent of Plato link status), `isLinkedMember` vs `isVerifiedPlato`, `openConnectModal` / `requireMemberAccess` gating, and full session cleanup on sign-out.
- **`ArenaContext.tsx` & `SupabaseArenaService`:** `SupabaseArenaService` is a standalone production class (does **not** inherit from `MockArenaService` and never silently falls back to mock data). `ArenaContext` resets and re-hydrates account-scoped state whenever `authUser?.id` changes.
- **Routing (`App.tsx`):**
  - Unauthenticated: `/`, `/privacy`, `/terms`, `/bracket/:slug`, `/spin/:slug`, and anonymous root `/:slug` (`<SharedResourcePage fallbackToIntro />`).
  - Authenticated: `/`, `/tournaments`, `/events`, `/events/:eventId`, `/zeno`, `/about`, `/leaderboard`, `/rules`, `/bracket`, `/bracket/:slug`, `/spin`, `/spin/:slug`, `/contest`, `/winners`, `/account`, `/tickets`, `/admin`, `/privacy`, `/terms`, `/:slug`.
- **Admin Studio (`/admin`):** 19 real no-code operational modules under `src/features/admin/` gated exclusively to the 5 Super Admins in `admin_registry`, with an `EDIT PAGE` shortcut in `DesktopHeader` jumping directly into the Visual Website Editor.
