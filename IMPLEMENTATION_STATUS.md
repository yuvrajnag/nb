# NOVA BLAZE — V3 Implementation Status Report

**Overall Launch Readiness:** **NOT READY FOR PUBLIC LAUNCH** (codebase, SQL migrations, Edge Functions, and automated unit/integration tests are complete and verified locally; live Supabase migration execution, Edge Function deployment, Google OAuth callback configuration, and secret rotation remain manual operator steps — see [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md)).

---

## Feature-by-Feature Honest Status Matrix

| Feature / Subsystem | Status | Verification Details |
|---|---|---|
| Intro Gate (single `SIGN IN WITH GOOGLE` CTA, no `CREATE ACCOUNT`, Privacy/Terms links) | **IMPLEMENTED AND VERIFIED** | Verified via Vitest & visual screenshot capture |
| Default Watcher Identity (`UNKNOWN`, `WATCHER`, `LVL ∞`, `0` Coins / `0` Pips, zero Google PII exposure) | **IMPLEMENTED AND VERIFIED** | Verified in `AuthContext.tsx`, SQL trigger `handle_new_auth_user`, and tests |
| Single-Screen `CONNECT PLATO` Modal (1 friend-link input, zero 6-step wizard, zero manual handle input) | **IMPLEMENTED AND VERIFIED** | Verified via Vitest; live Plato OpenGraph HTML verified against `https://platoapp.com/link/279km953iql1d` |
| SSRF-Hardened `resolve-plato-link` Edge Function (`LINKED` vs `VERIFIED` separation) | **IMPLEMENTED BUT EXTERNAL TEST PENDING** | Implemented in `supabase/functions/resolve-plato-link/index.ts`; awaiting `supabase functions deploy` |
| Complete `zeno-verify-webhook` Edge Function (HMAC-SHA256 + 120s replay guard + atomic challenge consume) | **IMPLEMENTED BUT EXTERNAL TEST PENDING** | Implemented in `supabase/functions/zeno-verify-webhook/index.ts`; awaiting deploy & `ZENO_WEBHOOK_SECRET` |
| Wallet Privacy Default (masked by default `useState(true)`, crossed-out eye, masks Pips/Coins/Pending/Delivered, resets on account switch) | **IMPLEMENTED AND VERIFIED** | Verified via Vitest & visual capture |
| Standalone Production `SupabaseArenaService` (no `MockArenaService` inheritance, zero silent mock fallback) | **IMPLEMENTED AND VERIFIED** | Verified via TypeScript check & code audit |
| Account State Isolation on User Switch / Sign-Out | **IMPLEMENTED AND VERIFIED** | Verified in `ArenaContext.tsx` & `AuthContext.tsx` |
| Live Spectator Mode (`SharedResourcePage.tsx` renders real `BracketCanvas` & Spin Wheel + Supabase Realtime + anonymous root `/:slug`) | **IMPLEMENTED BUT EXTERNAL TEST PENDING** | Implemented with `resolve_shared_resource` RPC & Realtime subscription; requires live DB migration & Realtime enabled |
| Creative Contests (derived authenticated identity, no manual username input, no fake Judge Pick fallback) | **IMPLEMENTED AND VERIFIED** | Verified via Vitest |
| Dedicated `/account` Dashboard & `/tickets` System (9 categories including read-only Prize Claim) | **IMPLEMENTED AND VERIFIED** | Verified via Vitest (live ticket submission requires SQL migrations applied) |
| Full 19-Module No-Code Admin Studio (`/admin`) + Visual Website Editor + `EDIT PAGE` shortcut | **IMPLEMENTED AND VERIFIED** | All 19 modules render real DB forms/tables/actions; `403` enforced for Watchers; works for Super Admins without Plato link |
| V3 SQL Hardening (column-level `profiles` lockdown, 5-admin `admin_registry`, `is_linked_member`, ownership check in `reserve_shared_slug`, unlisted anti-enumeration) | **IMPLEMENTED BUT EXTERNAL TEST PENDING** | Written in `20261206000001`, `20261206000002`, and `20261206000003`; awaiting execution in Supabase SQL Editor |
| Frame Studio (`1254×1254` transparent PNG export + 4 WebP templates + Supabase `avatar_frames` loader) | **IMPLEMENTED AND VERIFIED** | Verified in earlier captures & build |
| Zeno Guide Tutorials (Bracket, Spin, Frame using official `ZenoHeadEmblem`) | **IMPLEMENTED AND VERIFIED** | Verified in earlier captures & build |
| Live Google OAuth & Supabase Production Cutover | **IMPLEMENTED BUT EXTERNAL TEST PENDING** | Requires configuring Google OAuth provider in Supabase Dashboard + rotating exposed keys |
