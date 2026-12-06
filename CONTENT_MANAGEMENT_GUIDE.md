# NOVA BLAZE — Content Management Guide

All dynamic community content on NOVA BLAZE is persisted in PostgreSQL (`public.*`) and edited from **Admin Studio (`/admin`)**.

## 1. Visual Website Editor (`cms_pages` & `cms_revisions`)
- **Draft vs. Published:** Clicking **SAVE DRAFT** updates `draft_json` without changing what visitors see (`published_json`). Visitors can only read rows where `status = 'published'`.
- **Optimistic Concurrency:** Every save checks the current `revision` number. If another administrator published changes first, your save is safely blocked so you never silently overwrite their work.
- **Revision Rollback:** Every save/publish writes an immutable snapshot into `cms_revisions`. Click **LOAD** on any prior revision and click **PUBLISH LIVE** to roll back.

## 2. Events, Contests & Winners
- **Events (`events`):** Create drafts as `COMING SOON`, open registration as `UPCOMING`, activate as `LIVE`, and archive as `OVER`.
- **Creative Contests (`contests`, `contest_entries`, `contest_judge_decisions`):** Submissions always derive identity from the authenticated account (no manual username input). Judge Picks appear only after an admin explicitly selects one.
- **Winners & Entitlements (`event_winners`, `reward_entitlements`):** Each prize grants an entitlement in its exact currency (`PIPS` or `COINS`). Pips are never auto-converted into Coins.

## 3. Media Library & Frame Studio
- **Supported Formats:** PNG, JPG, and WEBP only (SVGs and executables are rejected both client-side and server-side).
- **Frame Studio Templates (`avatar_frames`):** Provide square `1254×1254` transparent PNG or WebP overlays. Disable seasonal frames without deleting historical references.

## 4. Seeding Initial Content
Run the idempotent seed generator:
```bash
node scripts/migrate-content-to-supabase.mjs
```
Then apply `supabase/migrations/20261206000003_seed_verified_content.sql` in the Supabase SQL Editor.
