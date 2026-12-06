-- ============================================================================
-- NOVA BLAZE — Enforce 1-to-1 Unique Plato Account per Google User + Cleanup
-- ============================================================================

-- 1. If the same Plato handle was previously linked to multiple Google accounts,
--    keep the earliest link and reset the duplicate accounts back to WATCHER.
with ranked as (
  select
    id,
    user_id,
    row_number() over (partition by plato_handle_normalized order by linked_at asc, id asc) as rn
  from public.linked_identity_claims
  where status <> 'REVOKED'
),
duplicates as (
  select id, user_id from ranked where rn > 1
)
update public.profiles p
set
  public_display_name = 'UNKNOWN',
  avatar_url = null,
  link_status = 'UNLINKED',
  level = null,
  xp = 0,
  rank_title = null,
  updated_at = now()
where p.id in (select user_id from duplicates);

with ranked as (
  select
    id,
    row_number() over (partition by plato_handle_normalized order by linked_at asc, id asc) as rn
  from public.linked_identity_claims
  where status <> 'REVOKED'
)
delete from public.linked_identity_claims
where id in (select id from ranked where rn > 1);

-- 2. Enforce strict database-level uniqueness: 1 Plato handle = max 1 active Google account
create unique index if not exists idx_linked_claims_unique_active_handle
  on public.linked_identity_claims (plato_handle_normalized)
  where status <> 'REVOKED';

-- 3. Ensure all existing linked members have at least Level 1 (never LVL ∞)
update public.profiles
set level = 1, updated_at = now()
where link_status in ('LINKED', 'VERIFIED') and level is null;

-- 4. Remove bare placeholder duplicate of dice-bday-bash (the rich event lives in the verified catalog)
delete from public.events
where slug = 'dice-bday-bash' and image_url is null;
