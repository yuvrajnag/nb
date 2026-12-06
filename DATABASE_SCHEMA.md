# NOVA BLAZE — Database Schema & RLS Reference

Full version-controlled SQL migration: [`supabase/migrations/20261206000001_initial_schema.sql`](./supabase/migrations/20261206000001_initial_schema.sql).

## Core Entity Groups
1. **Identity & RBAC**: `profiles`, `user_roles`, `role_permissions`, `plato_identities`, `identity_history`, `verification_challenges`, `avatar_frames`, `user_preferences`.
   - New `auth.users` rows automatically trigger `handle_new_auth_user()`, inserting `public_display_name = 'UNKNOWN'`, `link_status = 'UNLINKED'`, `level = null`, and `role = 'WATCHER'`.
   - `plato_identities` enforces `unique(user_id)` and `unique(plato_handle_normalized)` so one Plato identity binds to at most one NOVA BLAZE account.
2. **Zeno 2.0 Leaderboard**: `leaderboard_seasons`, `leaderboard_entries` with generated column `level = floor(xp / 250.0)::integer + 1`.
3. **Events, Winners & Vault**: `events`, `event_registrations`, `event_winners`, `reward_entitlements`, `reward_ledger`, `claim_tickets`, `claim_transactions`.
   - Rewards stored as integers in `PIPS` or `COINS` (never double-crediting Coin equivalents of Pip prizes).
   - Claim lifecycle: `ELIGIBLE → CLAIM_REQUESTED → APPROVED → DELIVERED` (plus `REJECTED`, `EXPIRED`, `CANCELLED`).
4. **Live Shared Resources**: `shared_resources`, `brackets`, `bracket_participants`, `bracket_matches`, `bracket_history`, `spin_wheels`, `spin_entries`, `spin_results`.
5. **Community, Moderation & Audit**: `contests`, `contest_entries`, `contest_votes`, `community_form_submissions`, `notifications`, `external_links`, `audit_logs`.

## Transactional RPCs
- `register_for_event(p_event_id)` — Row-locked (`FOR UPDATE`) capacity check preventing concurrent overbooking.
- `request_claim_ticket(p_entitlement_id, p_idempotency_key)` — Server-side owner, expiry, and idempotency verification.
- `execute_server_spin(p_wheel_id, p_idempotency_key, p_is_redraw)` — Creator-only CSPRNG (`gen_random_bytes`) winner selection.
- `reserve_shared_slug(p_slug, p_resource_type, p_resource_id, p_visibility)` — Reserved-route and regex validation.
