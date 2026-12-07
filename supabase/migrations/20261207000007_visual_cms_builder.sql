-- ============================================================================
-- NOVA BLAZE — Authoritative Visual Website Builder & Mobile-First CMS Schema
-- Separates published public state from admin-only draft workspaces, enforces
-- multi-admin revision concurrency, immutable version history, and protected
-- full-website savepoints (including the Original NOVA BLAZE baseline).
-- Non-destructive & idempotent: never overwrites existing operational data.
-- ============================================================================

-- 1. Public Published Website State (readable by all visitors; writable ONLY by Super Admins)
create table if not exists public.site_builder_published (
  id text primary key default 'live' check (id = 'live'),
  schema_version integer not null default 1,
  state_json jsonb not null default '{}'::jsonb,
  revision integer not null default 1 check (revision >= 1),
  summary text not null default 'Initial published state',
  published_by uuid references public.profiles(id) on delete set null,
  published_by_name text not null default 'System',
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Private Admin Draft Workspace (NEVER readable by anonymous or normal members!)
create table if not exists public.site_builder_draft (
  id text primary key default 'workspace' check (id = 'workspace'),
  schema_version integer not null default 1,
  state_json jsonb not null default '{}'::jsonb,
  revision integer not null default 1 check (revision >= 1),
  base_published_revision integer not null default 1,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_by_name text not null default 'Administrator',
  updated_at timestamptz not null default now()
);

-- 3. Immutable Version History (Super Admins can read & append; NEVER mutate or delete)
create table if not exists public.site_builder_revisions (
  id uuid primary key default gen_random_uuid(),
  revision integer not null,
  kind text not null check (kind in ('draft', 'publish', 'restore')),
  summary text not null default 'Updated website',
  affected_pages text[] not null default array[]::text[],
  state_json jsonb not null,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null default 'Administrator',
  created_at timestamptz not null default now()
);

create index if not exists idx_site_builder_revisions_created
  on public.site_builder_revisions (created_at desc);

-- 4. Full Website Presentation Savepoints (protected Original NOVA BLAZE baseline)
create table if not exists public.site_builder_savepoints (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  is_baseline boolean not null default false,
  is_auto boolean not null default false,
  state_json jsonb not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text not null default 'Administrator',
  created_at timestamptz not null default now()
);

create index if not exists idx_site_builder_savepoints_created
  on public.site_builder_savepoints (is_baseline desc, created_at desc);

-- Guard trigger: prevent deleting or overwriting any protected baseline savepoint
create or replace function public.guard_baseline_savepoint()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' and old.is_baseline = true then
    raise exception 'Protected Original NOVA BLAZE baseline savepoint cannot be deleted';
  end if;
  if tg_op = 'UPDATE' and old.is_baseline = true then
    raise exception 'Protected Original NOVA BLAZE baseline savepoint cannot be modified';
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_guard_baseline_savepoint on public.site_builder_savepoints;
create trigger trg_guard_baseline_savepoint
  before update or delete on public.site_builder_savepoints
  for each row execute function public.guard_baseline_savepoint();

-- 5. Media Asset Extensions (favorites & reference tracking for safe replacement)
alter table public.media_assets
  add column if not exists is_favorite boolean not null default false,
  add column if not exists usage_count integer not null default 0;

-- 6. Enable RLS & Strict Policies across new Visual CMS tables
alter table public.site_builder_published enable row level security;
alter table public.site_builder_draft enable row level security;
alter table public.site_builder_revisions enable row level security;
alter table public.site_builder_savepoints enable row level security;

-- Published state: public SELECT (safe presentation data only), Super Admin writes only
drop policy if exists "site_published_public_read" on public.site_builder_published;
create policy "site_published_public_read" on public.site_builder_published
  for select using (true);

drop policy if exists "site_published_admin_write" on public.site_builder_published;
create policy "site_published_admin_write" on public.site_builder_published
  for all to authenticated
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

-- Draft workspace: STRICTLY Super Admin only (zero disclosure to anon/members)
drop policy if exists "site_draft_admin_only" on public.site_builder_draft;
create policy "site_draft_admin_only" on public.site_builder_draft
  for all to authenticated
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

-- Revisions: STRICTLY Super Admin read & append only (immutable audit history)
drop policy if exists "site_revisions_admin_read" on public.site_builder_revisions;
create policy "site_revisions_admin_read" on public.site_builder_revisions
  for select to authenticated
  using (public.is_super_admin(auth.uid()));

drop policy if exists "site_revisions_admin_insert" on public.site_builder_revisions;
create policy "site_revisions_admin_insert" on public.site_builder_revisions
  for insert to authenticated
  with check (public.is_super_admin(auth.uid()));

-- Savepoints: STRICTLY Super Admin only
drop policy if exists "site_savepoints_admin_only" on public.site_builder_savepoints;
create policy "site_savepoints_admin_only" on public.site_builder_savepoints
  for all to authenticated
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

-- 7. Harden legacy cms_pages & site_themes so draft columns are NEVER exposed to non-admins
revoke select (draft_json) on public.cms_pages from anon, authenticated;
revoke select (draft_tokens) on public.site_themes from anon, authenticated;

-- Super Admins still read legacy tables through security definer RPCs or admin studio when needed;
-- grant safe column-only public select views for published data
create or replace view public.v_public_site_state as
  select id, schema_version, state_json, revision, summary, published_at, updated_at
  from public.site_builder_published
  where id = 'live';

grant select on public.v_public_site_state to anon, authenticated;

-- 8. Concurrency-Safe Draft Save RPC (prevents silent overwrite among 5 Super Admins)
create or replace function public.save_site_builder_draft(
  p_state jsonb,
  p_expected_revision integer,
  p_actor_name text default 'Administrator'
)
returns table (
  revision integer,
  updated_at timestamptz,
  updated_by_name text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_current record;
  v_next_rev integer;
  v_now timestamptz := now();
  v_name text := coalesce(nullif(trim(p_actor_name), ''), 'Administrator');
begin
  if v_uid is null or not public.is_super_admin(v_uid) then
    raise exception 'Forbidden: Super Administrator privileges required';
  end if;

  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'Invalid website draft payload';
  end if;

  select d.revision, d.updated_by_name, d.updated_at
  into v_current
  from public.site_builder_draft d
  where d.id = 'workspace'
  for update;

  if not found then
    insert into public.site_builder_draft (
      id, state_json, revision, base_published_revision, updated_by, updated_by_name, updated_at
    )
    values ('workspace', p_state, 1, 1, v_uid, v_name, v_now);
    v_next_rev := 1;
  else
    if p_expected_revision is not null and p_expected_revision > 0 and v_current.revision <> p_expected_revision then
      raise exception 'REVISION_CONFLICT: % updated this website at %. Reload the latest version before saving.',
        coalesce(v_current.updated_by_name, 'Another administrator'),
        to_char(v_current.updated_at at time zone 'UTC', 'HH24:MI UTC');
    end if;

    v_next_rev := v_current.revision + 1;
    update public.site_builder_draft
    set state_json = p_state,
        revision = v_next_rev,
        updated_by = v_uid,
        updated_by_name = v_name,
        updated_at = v_now
    where id = 'workspace';
  end if;

  return query select v_next_rev, v_now, v_name;
end;
$$;

revoke all on function public.save_site_builder_draft(jsonb, integer, text) from public;
grant execute on function public.save_site_builder_draft(jsonb, integer, text) to authenticated;

-- 9. Atomic Publish RPC (auto-savepoint + atomic publish + immutable revision + audit log)
create or replace function public.publish_site_builder(
  p_state jsonb,
  p_summary text default 'Published website changes',
  p_affected_pages text[] default array[]::text[],
  p_actor_name text default 'Administrator',
  p_kind text default 'publish'
)
returns table (
  published_revision integer,
  draft_revision integer,
  published_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prev public.site_builder_published%rowtype;
  v_pub_rev integer;
  v_draft_rev integer;
  v_now timestamptz := now();
  v_name text := coalesce(nullif(trim(p_actor_name), ''), 'Administrator');
  v_clean_summary text := coalesce(nullif(trim(p_summary), ''), 'Published website changes');
  v_clean_kind text := case when p_kind in ('publish', 'restore') then p_kind else 'publish' end;
begin
  if v_uid is null or not public.is_super_admin(v_uid) then
    raise exception 'Forbidden: Super Administrator privileges required';
  end if;

  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'Invalid publish payload';
  end if;

  select * into v_prev
  from public.site_builder_published
  where id = 'live'
  for update;

  if found then
    -- Create automatic pre-publish recovery savepoint of the previous live release
    insert into public.site_builder_savepoints (
      name, description, is_baseline, is_auto, state_json, created_by, created_by_name, created_at
    )
    values (
      'Auto-backup before v' || (v_prev.revision + 1),
      coalesce(v_prev.summary, 'Automatic pre-publish backup'),
      false,
      true,
      v_prev.state_json,
      v_uid,
      v_name,
      v_now
    );

    v_pub_rev := v_prev.revision + 1;
    update public.site_builder_published
    set state_json = p_state,
        revision = v_pub_rev,
        summary = v_clean_summary,
        published_by = v_uid,
        published_by_name = v_name,
        published_at = v_now,
        updated_at = v_now
    where id = 'live';
  else
    v_pub_rev := 1;
    insert into public.site_builder_published (
      id, state_json, revision, summary, published_by, published_by_name, published_at, updated_at
    )
    values ('live', p_state, 1, v_clean_summary, v_uid, v_name, v_now, v_now);
  end if;

  -- Synchronize draft workspace to the newly published release
  insert into public.site_builder_draft (
    id, state_json, revision, base_published_revision, updated_by, updated_by_name, updated_at
  )
  values ('workspace', p_state, 1, v_pub_rev, v_uid, v_name, v_now)
  on conflict (id) do update
    set state_json = excluded.state_json,
        revision = public.site_builder_draft.revision + 1,
        base_published_revision = v_pub_rev,
        updated_by = v_uid,
        updated_by_name = v_name,
        updated_at = v_now
  returning revision into v_draft_rev;

  -- Append immutable revision history entry
  insert into public.site_builder_revisions (
    revision, kind, summary, affected_pages, state_json, actor_id, actor_name, created_at
  )
  values (
    v_pub_rev, v_clean_kind, v_clean_summary, coalesce(p_affected_pages, array[]::text[]), p_state, v_uid, v_name, v_now
  );

  -- Append immutable security audit entry
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (
    v_uid,
    case when v_clean_kind = 'restore' then 'visual_cms_restore' else 'visual_cms_publish' end,
    'site_builder_published',
    'live',
    jsonb_build_object(
      'revision', v_pub_rev,
      'summary', v_clean_summary,
      'affected_pages', coalesce(p_affected_pages, array[]::text[])
    )
  );

  return query select v_pub_rev, v_draft_rev, v_now;
end;
$$;

revoke all on function public.publish_site_builder(jsonb, text, text[], text, text) from public;
grant execute on function public.publish_site_builder(jsonb, text, text[], text, text) to authenticated;

-- 10. Named Savepoint Creation RPC
create or replace function public.create_site_savepoint(
  p_name text,
  p_description text,
  p_state jsonb,
  p_actor_name text default 'Administrator',
  p_is_baseline boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_baseline_exists boolean;
begin
  if v_uid is null or not public.is_super_admin(v_uid) then
    raise exception 'Forbidden: Super Administrator privileges required';
  end if;

  if p_is_baseline then
    select exists(select 1 from public.site_builder_savepoints where is_baseline = true) into v_baseline_exists;
    if v_baseline_exists then
      select id into v_id from public.site_builder_savepoints where is_baseline = true limit 1;
      return v_id;
    end if;
  end if;

  insert into public.site_builder_savepoints (
    name, description, is_baseline, is_auto, state_json, created_by, created_by_name
  )
  values (
    coalesce(nullif(trim(p_name), ''), 'Saved Snapshot'),
    coalesce(trim(p_description), ''),
    p_is_baseline,
    false,
    p_state,
    v_uid,
    coalesce(nullif(trim(p_actor_name), ''), 'Administrator')
  )
  returning id into v_id;

  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (v_uid, 'visual_cms_savepoint', 'site_builder_savepoints', v_id::text, jsonb_build_object('name', p_name, 'is_baseline', p_is_baseline));

  return v_id;
end;
$$;

revoke all on function public.create_site_savepoint(text, text, jsonb, text, boolean) from public;
grant execute on function public.create_site_savepoint(text, text, jsonb, text, boolean) to authenticated;

-- Enable Realtime on published website state so all visitors receive live updates cleanly
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'site_builder_published'
  ) then
    alter publication supabase_realtime add table public.site_builder_published;
  end if;
end $$;
