-- ============================================================================
-- NOVA BLAZE — Production PostgreSQL Schema, RLS Policies & Transactional RPCs
-- ============================================================================
-- Strict defense-in-depth:
--   * Default-deny RLS on every table
--   * Public community data separated from private account data
--   * Server-controlled roles & permissions (never client-assigned)
--   * Append-only reward ledger & transactional claims (no double-crediting)
--   * Cryptographic CSPRNG server-side spin execution
--   * Row-locked transactional event capacity enforcement
--   * Centralized slug registry with reserved route protection
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Roles & Permissions
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum (
    'WATCHER',
    'MEMBER',
    'VOLUNTEER',
    'MODERATOR',
    'ADMIN',
    'DEV',
    'OWNER',
    'FOUNDER'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.account_link_status as enum (
    'UNLINKED',
    'PENDING_VERIFICATION',
    'VERIFIED',
    'SUSPENDED'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.claim_lifecycle_status as enum (
    'ELIGIBLE',
    'CLAIM_REQUESTED',
    'APPROVED',
    'DELIVERED',
    'REJECTED',
    'EXPIRED',
    'CANCELLED'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.reward_currency as enum ('PIPS', 'COINS');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.resource_visibility as enum ('public', 'unlisted', 'private');
exception when duplicate_object then null; end $$;

create table if not exists public.role_permissions (
  role public.app_role not null,
  permission text not null,
  primary key (role, permission)
);

insert into public.role_permissions (role, permission) values
  ('MODERATOR', 'forms:review'),
  ('MODERATOR', 'contests:moderate'),
  ('MODERATOR', 'verification:review'),
  ('ADMIN', 'forms:review'),
  ('ADMIN', 'contests:moderate'),
  ('ADMIN', 'contests:judge'),
  ('ADMIN', 'verification:review'),
  ('ADMIN', 'events:manage'),
  ('ADMIN', 'winners:publish'),
  ('ADMIN', 'claims:approve'),
  ('ADMIN', 'claims:deliver'),
  ('ADMIN', 'links:manage'),
  ('ADMIN', 'audit:read'),
  ('DEV', 'events:manage'),
  ('DEV', 'zeno:sync'),
  ('DEV', 'audit:read'),
  ('OWNER', 'roles:manage'),
  ('OWNER', 'events:manage'),
  ('OWNER', 'winners:publish'),
  ('OWNER', 'claims:approve'),
  ('OWNER', 'claims:deliver'),
  ('OWNER', 'verification:review'),
  ('OWNER', 'contests:judge'),
  ('OWNER', 'contests:moderate'),
  ('OWNER', 'forms:review'),
  ('OWNER', 'links:manage'),
  ('OWNER', 'zeno:sync'),
  ('OWNER', 'audit:read'),
  ('FOUNDER', 'roles:manage'),
  ('FOUNDER', 'events:manage'),
  ('FOUNDER', 'winners:publish'),
  ('FOUNDER', 'claims:approve'),
  ('FOUNDER', 'claims:deliver'),
  ('FOUNDER', 'verification:review'),
  ('FOUNDER', 'contests:judge'),
  ('FOUNDER', 'contests:moderate'),
  ('FOUNDER', 'forms:review'),
  ('FOUNDER', 'links:manage'),
  ('FOUNDER', 'zeno:sync'),
  ('FOUNDER', 'audit:read')
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 2. Profiles, User Roles & Plato Identity Verification
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  public_display_name text not null default 'UNKNOWN',
  avatar_url text,
  link_status public.account_link_status not null default 'UNLINKED',
  level integer check (level is null or level >= 1),
  xp integer not null default 0 check (xp >= 0),
  rank_title text,
  frame_template_id text not null default 'nova-blue',
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role public.app_role not null default 'WATCHER',
  assigned_by uuid references public.profiles(id),
  assigned_at timestamptz not null default now()
);

create table if not exists public.plato_identities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  stable_provider_id text unique,
  plato_handle text not null,
  plato_handle_normalized text not null unique,
  plato_avatar_url text,
  verified_at timestamptz not null default now(),
  last_refreshed_at timestamptz not null default now(),
  verification_method text not null check (verification_method in ('zeno_challenge', 'staff_manual')),
  verified_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.identity_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null check (event_type in ('linked', 'refreshed', 'handle_changed', 'unlinked', 'recovered')),
  previous_handle text,
  new_handle text,
  actor_id uuid references public.profiles(id),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.verification_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  intended_plato_handle text not null,
  intended_handle_normalized text not null,
  challenge_code text not null unique,
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 5),
  status text not null default 'PENDING' check (status in ('PENDING', 'VERIFIED', 'EXPIRED', 'CONSUMED', 'FAILED')),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_verification_challenges_user on public.verification_challenges(user_id, created_at desc);

create table if not exists public.avatar_frames (
  id text primary key,
  name text not null,
  asset_path text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

insert into public.avatar_frames (id, name, asset_path, sort_order) values
  ('nova-blue', 'NOVA BLUE', '/frames/nova-blue.webp', 1),
  ('nova-silver', 'NOVA SILVER', '/frames/nova-silver.webp', 2),
  ('nova-purple', 'NOVA PURPLE', '/frames/nova-purple.webp', 3),
  ('nova-crimson', 'NOVA CRIMSON', '/frames/nova-crimson.webp', 4)
on conflict do nothing;

create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  sfx_enabled boolean not null default true,
  analytics_consent boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Automatically provision Watcher profile & WATCHER role on new Supabase Auth user
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Never leak Google display name, email, or avatar into public profile
  insert into public.profiles (id, public_display_name, link_status, level, xp, rank_title)
  values (new.id, 'UNKNOWN', 'UNLINKED', null, 0, null)
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'WATCHER')
  on conflict (user_id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Helper permission checks
create or replace function public.has_permission(p_uid uuid, p_perm text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role = ur.role
    where ur.user_id = p_uid
      and rp.permission = p_perm
  );
$$;

create or replace function public.is_verified_member(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = p_uid
      and p.link_status = 'VERIFIED'
      and p.is_suspended = false
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. Zeno 2.0 Leaderboard Seasons & Entries
-- ----------------------------------------------------------------------------
create table if not exists public.leaderboard_seasons (
  id uuid primary key default gen_random_uuid(),
  season_key text not null unique,
  label text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  is_active boolean not null default false,
  last_synced_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.leaderboard_seasons(id) on delete cascade,
  plato_identity_id uuid references public.plato_identities(id) on delete set null,
  stable_provider_id text,
  plato_handle text not null,
  plato_handle_normalized text not null,
  xp integer not null default 0 check (xp >= 0),
  level integer generated always as (floor(xp / 250.0)::integer + 1) stored,
  rank_position integer not null check (rank_position >= 1),
  rank_title text not null,
  message_count integer,
  synced_at timestamptz not null default now(),
  unique (season_id, plato_handle_normalized)
);

create index if not exists idx_lb_entries_season_rank on public.leaderboard_entries(season_id, rank_position asc);

-- ----------------------------------------------------------------------------
-- 4. Events, Registrations, Winners, Entitlements & Append-Only Reward Ledger
-- ----------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null check (category in ('bday', 'themed')),
  status text not null check (status in ('LIVE', 'UPCOMING', 'COMING SOON', 'OVER')),
  starts_at timestamptz,
  ends_at timestamptz,
  registration_deadline timestamptz,
  capacity integer check (capacity is null or capacity >= 1),
  prize_pool_label text not null default '',
  theme text,
  requirements text not null default '',
  about text not null default '',
  image_url text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  plato_identity_id uuid not null references public.plato_identities(id),
  status text not null default 'CONFIRMED' check (status in ('CONFIRMED', 'WAITLISTED', 'CANCELLED')),
  registered_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create table if not exists public.event_winners (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete set null,
  event_slug text not null,
  source_import_key text unique,
  plato_identity_id uuid references public.plato_identities(id) on delete set null,
  winner_handle text not null,
  winner_handle_normalized text not null,
  placement_label text not null,
  reward_amount integer not null check (reward_amount > 0),
  reward_currency public.reward_currency not null default 'PIPS',
  claim_host text,
  reconciliation_status text not null default 'VERIFIED' check (reconciliation_status in ('VERIFIED', 'PENDING_RECONCILIATION')),
  published_by uuid references public.profiles(id),
  published_at timestamptz not null default now()
);

create index if not exists idx_event_winners_handle on public.event_winners(winner_handle_normalized);

create table if not exists public.reward_entitlements (
  id uuid primary key default gen_random_uuid(),
  winner_record_id uuid unique references public.event_winners(id) on delete restrict,
  user_id uuid references public.profiles(id) on delete set null,
  plato_identity_id uuid references public.plato_identities(id) on delete set null,
  source_label text not null,
  amount integer not null check (amount > 0),
  currency public.reward_currency not null default 'PIPS',
  claim_host text,
  lifecycle_status public.claim_lifecycle_status not null default 'ELIGIBLE',
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reward_entitlements_user on public.reward_entitlements(user_id, lifecycle_status);

create table if not exists public.claim_tickets (
  id uuid primary key default gen_random_uuid(),
  entitlement_id uuid not null unique references public.reward_entitlements(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete cascade,
  ticket_code text not null unique,
  idempotency_key text not null unique,
  status public.claim_lifecycle_status not null default 'CLAIM_REQUESTED',
  expires_at timestamptz not null,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  delivered_at timestamptz,
  staff_note text,
  created_at timestamptz not null default now()
);

create table if not exists public.claim_transactions (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.claim_tickets(id) on delete restrict,
  from_status public.claim_lifecycle_status not null,
  to_status public.claim_lifecycle_status not null,
  actor_id uuid not null references public.profiles(id),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.reward_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  entitlement_id uuid references public.reward_entitlements(id) on delete restrict,
  currency public.reward_currency not null,
  delta integer not null check (delta <> 0),
  entry_type text not null check (entry_type in ('ENTITLEMENT_GRANTED', 'CLAIM_DELIVERED', 'ADJUSTMENT', 'REVERSAL')),
  actor_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_reward_ledger_user on public.reward_ledger(user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 5. Centralized Slug Registry, Live Brackets & Live Spin Wheels
-- ----------------------------------------------------------------------------
create table if not exists public.shared_resources (
  slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{2,60}[a-z0-9]$'),
  resource_type text not null check (resource_type in ('bracket', 'spin')),
  resource_id uuid not null unique,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  visibility public.resource_visibility not null default 'public',
  created_at timestamptz not null default now()
);

create table if not exists public.brackets (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  slug text unique references public.shared_resources(slug) on delete set null,
  name text not null,
  description text not null default '',
  format text not null check (format in ('single_elim', 'double_elim', 'round_robin', 'groups')),
  visibility public.resource_visibility not null default 'public',
  state_json jsonb not null,
  version integer not null default 1 check (version >= 1),
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bracket_participants (
  id uuid primary key default gen_random_uuid(),
  bracket_id uuid not null references public.brackets(id) on delete cascade,
  participant_key text not null,
  display_name text not null,
  seed integer not null check (seed >= 1),
  is_locked boolean not null default false,
  unique (bracket_id, participant_key)
);

create table if not exists public.bracket_matches (
  id uuid primary key default gen_random_uuid(),
  bracket_id uuid not null references public.brackets(id) on delete cascade,
  match_key text not null,
  lane text not null,
  round_index integer not null,
  p1_key text,
  p2_key text,
  winner_key text,
  score_p1 integer,
  score_p2 integer,
  status text not null default 'pending',
  updated_at timestamptz not null default now(),
  unique (bracket_id, match_key)
);

create table if not exists public.bracket_history (
  id uuid primary key default gen_random_uuid(),
  bracket_id uuid not null references public.brackets(id) on delete cascade,
  actor_id uuid not null references public.profiles(id),
  action text not null,
  version integer not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.spin_wheels (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  slug text unique references public.shared_resources(slug) on delete set null,
  title text not null default 'NOVA BLAZE SPIN WHEEL',
  prize_label text not null default '',
  allow_repeat_winners boolean not null default false,
  visibility public.resource_visibility not null default 'public',
  is_spinning boolean not null default false,
  last_spin_started_at timestamptz,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.spin_entries (
  id uuid primary key default gen_random_uuid(),
  wheel_id uuid not null references public.spin_wheels(id) on delete cascade,
  label text not null,
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.spin_results (
  id uuid primary key default gen_random_uuid(),
  wheel_id uuid not null references public.spin_wheels(id) on delete cascade,
  idempotency_key text not null unique,
  winner_entry_id uuid references public.spin_entries(id) on delete set null,
  winner_label text not null,
  prize_label text not null default '',
  is_redraw boolean not null default false,
  spun_by uuid not null references public.profiles(id),
  spun_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. Community Showcase Contests, Forms, Notifications, External Links & Audit
-- ----------------------------------------------------------------------------
create table if not exists public.contests (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  prize_label text not null default '',
  is_open boolean not null default false,
  opens_at timestamptz,
  closes_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.contest_entries (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  caption text not null default '',
  storage_path text not null,
  is_judge_pick boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (contest_id, user_id)
);

create table if not exists public.contest_votes (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests(id) on delete cascade,
  entry_id uuid not null references public.contest_entries(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (contest_id, voter_id)
);

create table if not exists public.community_form_submissions (
  id uuid primary key default gen_random_uuid(),
  ticket_id text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  form_type text not null check (form_type in ('staff', 'sponsor', 'suggestion', 'support', 'report')),
  payload jsonb not null,
  status text not null default 'SUBMITTED' check (status in ('SUBMITTED', 'UNDER_REVIEW', 'RESOLVED', 'REJECTED', 'CLOSED')),
  reviewed_by uuid references public.profiles(id),
  staff_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in ('account', 'reward', 'verification', 'event', 'system')),
  title text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.external_links (
  key text primary key,
  label text not null,
  url text not null check (url ~ '^https://'),
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  target_type text not null,
  target_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);

-- ----------------------------------------------------------------------------
-- 7. Transactional Server RPCs (Security Definer)
-- ----------------------------------------------------------------------------

-- 7a. Transactional Event Registration (prevents concurrent overbooking)
create or replace function public.register_for_event(p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_event public.events%rowtype;
  v_plato_id uuid;
  v_confirmed_count integer;
  v_status text := 'CONFIRMED';
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.is_verified_member(v_uid) then
    raise exception 'Verified Plato account required to register for events';
  end if;

  select id into v_plato_id from public.plato_identities where user_id = v_uid;
  if v_plato_id is null then
    raise exception 'Verified Plato identity not found';
  end if;

  -- Lock event row to serialize concurrent capacity checks
  select * into v_event from public.events where id = p_event_id for update;
  if not found then
    raise exception 'Event not found';
  end if;

  if v_event.status = 'OVER' then
    raise exception 'Event has already ended';
  end if;

  if v_event.registration_deadline is not null and now() > v_event.registration_deadline then
    raise exception 'Registration deadline has passed';
  end if;

  if exists (
    select 1 from public.event_registrations
    where event_id = p_event_id and user_id = v_uid and status <> 'CANCELLED'
  ) then
    raise exception 'Already registered for this event';
  end if;

  select count(*) into v_confirmed_count
  from public.event_registrations
  where event_id = p_event_id and status = 'CONFIRMED';

  if v_event.capacity is not null and v_confirmed_count >= v_event.capacity then
    v_status := 'WAITLISTED';
  end if;

  insert into public.event_registrations (event_id, user_id, plato_identity_id, status)
  values (p_event_id, v_uid, v_plato_id, v_status);

  return jsonb_build_object('status', v_status, 'event_id', p_event_id);
end;
$$;

-- 7b. Secure Claim Ticket Request (server validates owner, amount, currency & idempotency)
create or replace function public.request_claim_ticket(
  p_entitlement_id uuid,
  p_idempotency_key text
)
returns public.claim_tickets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_ent public.reward_entitlements%rowtype;
  v_existing public.claim_tickets%rowtype;
  v_ticket public.claim_tickets%rowtype;
  v_code text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.is_verified_member(v_uid) then
    raise exception 'Verified Plato account required to claim rewards';
  end if;

  if p_idempotency_key is null or length(trim(p_idempotency_key)) < 8 then
    raise exception 'Valid idempotency key required';
  end if;

  -- Idempotent replay returns existing ticket for same owner
  select * into v_existing
  from public.claim_tickets
  where idempotency_key = p_idempotency_key and user_id = v_uid;
  if found then
    return v_existing;
  end if;

  select * into v_ent from public.reward_entitlements where id = p_entitlement_id for update;
  if not found then
    raise exception 'Reward entitlement not found';
  end if;

  if v_ent.user_id <> v_uid then
    raise exception 'Forbidden: reward belongs to another account';
  end if;

  if v_ent.lifecycle_status <> 'ELIGIBLE' then
    raise exception 'Reward is not eligible for claim (status: %)', v_ent.lifecycle_status;
  end if;

  if v_ent.expires_at is not null and now() > v_ent.expires_at then
    update public.reward_entitlements
      set lifecycle_status = 'EXPIRED', updated_at = now()
      where id = p_entitlement_id;
    raise exception 'Reward claim window has expired';
  end if;

  v_code := 'NB-' || upper(encode(gen_random_bytes(5), 'hex'));

  update public.reward_entitlements
    set lifecycle_status = 'CLAIM_REQUESTED', updated_at = now()
    where id = p_entitlement_id;

  insert into public.claim_tickets (
    entitlement_id, user_id, ticket_code, idempotency_key, status, expires_at
  )
  values (
    p_entitlement_id,
    v_uid,
    v_code,
    p_idempotency_key,
    'CLAIM_REQUESTED',
    coalesce(v_ent.expires_at, now() + interval '48 hours')
  )
  returning * into v_ticket;

  insert into public.claim_transactions (ticket_id, from_status, to_status, actor_id, note)
  values (v_ticket.id, 'ELIGIBLE', 'CLAIM_REQUESTED', v_uid, 'Member requested claim ticket');

  return v_ticket;
end;
$$;

-- 7c. Cryptographically Secure Server-Side Spin Execution (creator-only, atomic)
create or replace function public.execute_server_spin(
  p_wheel_id uuid,
  p_idempotency_key text,
  p_is_redraw boolean default false
)
returns public.spin_results
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_wheel public.spin_wheels%rowtype;
  v_existing public.spin_results%rowtype;
  v_entries public.spin_entries[];
  v_count integer;
  v_rand_bytes bytea;
  v_rand_int bigint;
  v_chosen public.spin_entries;
  v_result public.spin_results%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_existing from public.spin_results where idempotency_key = p_idempotency_key;
  if found then
    return v_existing;
  end if;

  select * into v_wheel from public.spin_wheels where id = p_wheel_id for update;
  if not found then
    raise exception 'Spin wheel not found';
  end if;

  if v_wheel.creator_id <> v_uid then
    raise exception 'Forbidden: only the wheel creator can spin this wheel';
  end if;

  if v_wheel.is_archived then
    raise exception 'Archived wheels cannot be spun';
  end if;

  if v_wheel.is_spinning and v_wheel.last_spin_started_at > now() - interval '6 seconds' then
    raise exception 'A spin is already in progress';
  end if;

  select array_agg(e order by e.position asc, e.created_at asc)
  into v_entries
  from public.spin_entries e
  where e.wheel_id = p_wheel_id and e.is_active = true;

  v_count := coalesce(array_length(v_entries, 1), 0);
  if v_count < 2 then
    raise exception 'At least 2 active entries are required to spin';
  end if;

  -- CSPRNG selection using pgcrypto
  v_rand_bytes := gen_random_bytes(4);
  v_rand_int := (
    (get_byte(v_rand_bytes, 0)::bigint << 24) |
    (get_byte(v_rand_bytes, 1)::bigint << 16) |
    (get_byte(v_rand_bytes, 2)::bigint << 8) |
    get_byte(v_rand_bytes, 3)::bigint
  );
  v_chosen := v_entries[(v_rand_int % v_count) + 1];

  update public.spin_wheels
    set is_spinning = true, last_spin_started_at = now(), updated_at = now()
    where id = p_wheel_id;

  if not v_wheel.allow_repeat_winners then
    update public.spin_entries set is_active = false where id = v_chosen.id;
  end if;

  insert into public.spin_results (
    wheel_id, idempotency_key, winner_entry_id, winner_label, prize_label, is_redraw, spun_by
  )
  values (
    p_wheel_id, p_idempotency_key, v_chosen.id, v_chosen.label, v_wheel.prize_label, p_is_redraw, v_uid
  )
  returning * into v_result;

  return v_result;
end;
$$;

-- 7d. Centralized Slug Reservation with Reserved Route Protection
create or replace function public.reserve_shared_slug(
  p_slug text,
  p_resource_type text,
  p_resource_id uuid,
  p_visibility public.resource_visibility default 'public'
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := lower(trim(p_slug));
  v_reserved text[] := array[
    'home','about','zeno','rules','events','tournaments','leaderboard',
    'winners','contest','bracket','spin','auth','admin','login','logout',
    'privacy','terms','account','profile','support','api','assets','frames'
  ];
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if v_clean !~ '^[a-z0-9][a-z0-9-]{2,60}[a-z0-9]$' then
    raise exception 'Slug must be 4-62 lowercase letters, numbers, or hyphens';
  end if;

  if v_clean = any(v_reserved) then
    raise exception 'That URL slug is reserved by NOVA BLAZE';
  end if;

  insert into public.shared_resources (slug, resource_type, resource_id, creator_id, visibility)
  values (v_clean, p_resource_type, p_resource_id, v_uid, p_visibility);

  return v_clean;
end;
$$;

-- ----------------------------------------------------------------------------
-- 8. Row Level Security (Default-Deny)
-- ----------------------------------------------------------------------------
alter table public.role_permissions enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.plato_identities enable row level security;
alter table public.identity_history enable row level security;
alter table public.verification_challenges enable row level security;
alter table public.avatar_frames enable row level security;
alter table public.user_preferences enable row level security;
alter table public.leaderboard_seasons enable row level security;
alter table public.leaderboard_entries enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.event_winners enable row level security;
alter table public.reward_entitlements enable row level security;
alter table public.claim_tickets enable row level security;
alter table public.claim_transactions enable row level security;
alter table public.reward_ledger enable row level security;
alter table public.shared_resources enable row level security;
alter table public.brackets enable row level security;
alter table public.bracket_participants enable row level security;
alter table public.bracket_matches enable row level security;
alter table public.bracket_history enable row level security;
alter table public.spin_wheels enable row level security;
alter table public.spin_entries enable row level security;
alter table public.spin_results enable row level security;
alter table public.contests enable row level security;
alter table public.contest_entries enable row level security;
alter table public.contest_votes enable row level security;
alter table public.community_form_submissions enable row level security;
alter table public.notifications enable row level security;
alter table public.external_links enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles: users read/update only their own non-privileged fields; staff with review perm may read
create policy "profiles_select_self" on public.profiles
  for select using (auth.uid() = id or public.has_permission(auth.uid(), 'verification:review'));

create policy "profiles_update_self_safe" on public.profiles
  for update using (auth.uid() = id)
  with check (
    auth.uid() = id
    and link_status = (select p.link_status from public.profiles p where p.id = auth.uid())
    and is_suspended = (select p.is_suspended from public.profiles p where p.id = auth.uid())
  );

-- User Roles: read own role; ONLY owners/founders with roles:manage may write
create policy "user_roles_select_self" on public.user_roles
  for select using (auth.uid() = user_id or public.has_permission(auth.uid(), 'roles:manage'));

create policy "user_roles_manage_privileged" on public.user_roles
  for all using (public.has_permission(auth.uid(), 'roles:manage'))
  with check (public.has_permission(auth.uid(), 'roles:manage'));

-- Plato identities & history: private to owner and verification staff
create policy "plato_identities_select" on public.plato_identities
  for select using (auth.uid() = user_id or public.has_permission(auth.uid(), 'verification:review'));

create policy "identity_history_select" on public.identity_history
  for select using (auth.uid() = user_id or public.has_permission(auth.uid(), 'audit:read'));

create policy "verification_challenges_self" on public.verification_challenges
  for select using (auth.uid() = user_id or public.has_permission(auth.uid(), 'verification:review'));

create policy "verification_challenges_insert_self" on public.verification_challenges
  for insert with check (auth.uid() = user_id);

-- Public reference tables (read-only for anon/authenticated)
create policy "avatar_frames_public_read" on public.avatar_frames
  for select using (is_active = true);

create policy "leaderboard_seasons_public_read" on public.leaderboard_seasons
  for select using (true);

create policy "leaderboard_entries_public_read" on public.leaderboard_entries
  for select using (true);

create policy "events_public_read" on public.events
  for select using (true);

create policy "events_staff_write" on public.events
  for all using (public.has_permission(auth.uid(), 'events:manage'))
  with check (public.has_permission(auth.uid(), 'events:manage'));

create policy "event_winners_public_read" on public.event_winners
  for select using (true);

create policy "event_winners_staff_write" on public.event_winners
  for all using (public.has_permission(auth.uid(), 'winners:publish'))
  with check (public.has_permission(auth.uid(), 'winners:publish'));

create policy "external_links_public_read" on public.external_links
  for select using (true);

create policy "external_links_staff_write" on public.external_links
  for all using (public.has_permission(auth.uid(), 'links:manage'))
  with check (public.has_permission(auth.uid(), 'links:manage'));

-- Event registrations: own rows + staff
create policy "event_registrations_select" on public.event_registrations
  for select using (auth.uid() = user_id or public.has_permission(auth.uid(), 'events:manage'));

-- Wallet / Rewards / Claims: strictly own rows + claims staff (writes ONLY via SECURITY DEFINER RPCs)
create policy "reward_entitlements_select" on public.reward_entitlements
  for select using (auth.uid() = user_id or public.has_permission(auth.uid(), 'claims:approve'));

create policy "claim_tickets_select" on public.claim_tickets
  for select using (auth.uid() = user_id or public.has_permission(auth.uid(), 'claims:approve'));

create policy "claim_transactions_select" on public.claim_transactions
  for select using (
    exists (select 1 from public.claim_tickets t where t.id = ticket_id and t.user_id = auth.uid())
    or public.has_permission(auth.uid(), 'claims:approve')
  );

create policy "reward_ledger_select" on public.reward_ledger
  for select using (auth.uid() = user_id or public.has_permission(auth.uid(), 'audit:read'));

-- Shared resources, Brackets & Spin Wheels: public/unlisted readable by all; ONLY creator can mutate
create policy "shared_resources_read" on public.shared_resources
  for select using (visibility in ('public', 'unlisted') or auth.uid() = creator_id);

create policy "brackets_read" on public.brackets
  for select using (visibility in ('public', 'unlisted') or auth.uid() = creator_id);

create policy "brackets_insert_creator" on public.brackets
  for insert with check (auth.uid() = creator_id);

create policy "brackets_update_creator" on public.brackets
  for update using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

create policy "brackets_delete_creator" on public.brackets
  for delete using (auth.uid() = creator_id);

create policy "spin_wheels_read" on public.spin_wheels
  for select using (visibility in ('public', 'unlisted') or auth.uid() = creator_id);

create policy "spin_wheels_insert_creator" on public.spin_wheels
  for insert with check (auth.uid() = creator_id);

create policy "spin_wheels_update_creator" on public.spin_wheels
  for update using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

create policy "spin_entries_read" on public.spin_entries
  for select using (
    exists (
      select 1 from public.spin_wheels w
      where w.id = wheel_id and (w.visibility in ('public', 'unlisted') or w.creator_id = auth.uid())
    )
  );

create policy "spin_entries_write_creator" on public.spin_entries
  for all using (
    exists (select 1 from public.spin_wheels w where w.id = wheel_id and w.creator_id = auth.uid())
  )
  with check (
    exists (select 1 from public.spin_wheels w where w.id = wheel_id and w.creator_id = auth.uid())
  );

create policy "spin_results_read" on public.spin_results
  for select using (
    exists (
      select 1 from public.spin_wheels w
      where w.id = wheel_id and (w.visibility in ('public', 'unlisted') or w.creator_id = auth.uid())
    )
  );

-- Contests & Votes
create policy "contests_public_read" on public.contests for select using (true);

create policy "contest_entries_public_read" on public.contest_entries
  for select using (is_hidden = false or auth.uid() = user_id or public.has_permission(auth.uid(), 'contests:moderate'));

create policy "contest_entries_insert_verified" on public.contest_entries
  for insert with check (
    auth.uid() = user_id
    and public.is_verified_member(auth.uid())
    and exists (select 1 from public.contests c where c.id = contest_id and c.is_open = true)
  );

create policy "contest_votes_insert_verified" on public.contest_votes
  for insert with check (
    auth.uid() = voter_id
    and public.is_verified_member(auth.uid())
  );

create policy "contest_votes_select_public" on public.contest_votes for select using (true);

-- Community Forms, Preferences, Notifications & Audit Logs
create policy "forms_self_or_staff_select" on public.community_form_submissions
  for select using (auth.uid() = user_id or public.has_permission(auth.uid(), 'forms:review'));

create policy "forms_insert_auth" on public.community_form_submissions
  for insert with check (auth.uid() = user_id);

create policy "forms_staff_update" on public.community_form_submissions
  for update using (public.has_permission(auth.uid(), 'forms:review'));

create policy "user_preferences_self" on public.user_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "notifications_self" on public.notifications
  for select using (auth.uid() = user_id);

create policy "notifications_mark_read" on public.notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "audit_logs_staff_read" on public.audit_logs
  for select using (public.has_permission(auth.uid(), 'audit:read'));
