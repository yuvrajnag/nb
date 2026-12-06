-- ============================================================================
-- NOVA BLAZE V3 — Hardened Security, 5-Admin Registry, Full CMS & Ticket System
-- ============================================================================

-- 1. Expand account_link_status to separate LINKED (ordinary member) vs VERIFIED
alter type public.account_link_status add value if not exists 'LINKED';
alter type public.account_link_status add value if not exists 'RESTRICTED';

-- Allow nullable claim_tickets.expires_at (never fabricate a 48h window)
alter table public.claim_tickets alter column expires_at drop not null;

-- 2. Private 5-Super-Administrator Registry (separate from public staff_directory)
create table if not exists public.admin_registry (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  authorized_email_lower text not null unique,
  label text not null default 'Administrator',
  is_active boolean not null default true,
  added_at timestamptz not null default now(),
  revoked_at timestamptz
);

alter table public.admin_registry enable row level security;
revoke all on public.admin_registry from anon, authenticated;

-- Enforce maximum 5 active administrators and prevent removing the last active admin
create or replace function public.guard_admin_registry()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_active integer;
begin
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.is_active = true) then
    select count(*) into v_active from public.admin_registry where is_active = true and id <> coalesce(new.id, gen_random_uuid());
    if v_active >= 5 then
      raise exception 'Maximum of 5 active Super Administrators allowed';
    end if;
  end if;

  if (tg_op = 'DELETE' and old.is_active = true) or (tg_op = 'UPDATE' and old.is_active = true and new.is_active = false) then
    select count(*) into v_active from public.admin_registry where is_active = true and id <> old.id;
    if v_active < 1 then
      raise exception 'Cannot revoke or delete the last active Super Administrator';
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_guard_admin_registry on public.admin_registry;
create trigger trg_guard_admin_registry
  before insert or update or delete on public.admin_registry
  for each row execute function public.guard_admin_registry();

-- Trusted server check for Super Admin (works independently of Plato link status!)
create or replace function public.is_super_admin(p_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.admin_registry ar
    join auth.users u on u.id = p_uid
    where ar.is_active = true
      and u.email_confirmed_at is not null
      and (
        ar.user_id = p_uid
        or lower(u.email) = ar.authorized_email_lower
      )
  );
$$;

revoke all on function public.is_super_admin(uuid) from public;
grant execute on function public.is_super_admin(uuid) to authenticated;

-- Upgrade has_permission so all 5 Super Admins automatically pass every admin permission check
create or replace function public.has_permission(p_uid uuid, p_perm text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin(p_uid) or exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role = ur.role
    where ur.user_id = p_uid
      and rp.permission = p_perm
  );
$$;

-- Linked member eligibility check (Watchers & Suspended accounts fail)
create or replace function public.is_linked_member(p_uid uuid default auth.uid())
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
      and p.link_status in ('LINKED', 'VERIFIED')
      and p.is_suspended = false
  );
$$;

-- 3. Column-Level Privilege Lockdown on public.profiles
-- Ordinary users may ONLY update frame_template_id directly; xp/level/rank/link_status/is_suspended are server-only!
revoke update on public.profiles from anon, authenticated;
grant update (frame_template_id) on public.profiles to authenticated;

drop policy if exists "profiles_update_self_safe" on public.profiles;
create policy "profiles_update_frame_self" on public.profiles
  for update using (auth.uid() = id and is_suspended = false)
  with check (auth.uid() = id and is_suspended = false);

-- 4. Linked Plato Identity Claims (unverified assertions kept separate from verified ownership)
create table if not exists public.linked_identity_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  plato_handle text not null,
  plato_handle_normalized text not null,
  plato_avatar_url text,
  stable_provider_id text,
  status text not null default 'LINKED' check (status in ('LINKED', 'DISPUTED', 'REVOKED')),
  linked_at timestamptz not null default now(),
  last_refreshed_at timestamptz not null default now()
);

create index if not exists idx_linked_claims_handle on public.linked_identity_claims(plato_handle_normalized);
alter table public.linked_identity_claims enable row level security;

create policy "linked_claims_select_self_or_admin" on public.linked_identity_claims
  for select using (auth.uid() = user_id or public.is_super_admin(auth.uid()));

-- 5. Fix Creator Policies (require is_linked_member) & Unlisted Enumeration Protection
drop policy if exists "brackets_insert_creator" on public.brackets;
create policy "brackets_insert_member" on public.brackets
  for insert with check (auth.uid() = creator_id and public.is_linked_member(auth.uid()));

drop policy if exists "brackets_update_creator" on public.brackets;
create policy "brackets_update_member" on public.brackets
  for update using (auth.uid() = creator_id and public.is_linked_member(auth.uid()))
  with check (auth.uid() = creator_id and public.is_linked_member(auth.uid()));

drop policy if exists "spin_wheels_insert_creator" on public.spin_wheels;
create policy "spin_wheels_insert_member" on public.spin_wheels
  for insert with check (auth.uid() = creator_id and public.is_linked_member(auth.uid()));

drop policy if exists "spin_wheels_update_creator" on public.spin_wheels;
create policy "spin_wheels_update_member" on public.spin_wheels
  for update using (auth.uid() = creator_id and public.is_linked_member(auth.uid()))
  with check (auth.uid() = creator_id and public.is_linked_member(auth.uid()));

-- Prevent enumerating unlisted rows via broad SELECT *; only public or own rows are listable
drop policy if exists "shared_resources_read" on public.shared_resources;
create policy "shared_resources_public_or_owner" on public.shared_resources
  for select using (visibility = 'public' or auth.uid() = creator_id or public.is_super_admin(auth.uid()));

drop policy if exists "brackets_read" on public.brackets;
create policy "brackets_public_or_owner" on public.brackets
  for select using (visibility = 'public' or auth.uid() = creator_id or public.is_super_admin(auth.uid()));

drop policy if exists "spin_wheels_read" on public.spin_wheels;
create policy "spin_wheels_public_or_owner" on public.spin_wheels
  for select using (visibility = 'public' or auth.uid() = creator_id or public.is_super_admin(auth.uid()));

-- Exact-slug spectator resolver RPC (allows direct unlisted & public links without exposing private owner fields!)
create or replace function public.resolve_shared_resource(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean text := lower(trim(p_slug));
  v_res public.shared_resources%rowtype;
  v_bracket public.brackets%rowtype;
  v_wheel public.spin_wheels%rowtype;
  v_entries jsonb;
  v_results jsonb;
begin
  select * into v_res from public.shared_resources where slug = v_clean;
  if not found then
    return null;
  end if;

  if v_res.visibility = 'private' and v_res.creator_id <> auth.uid() and not public.is_super_admin(auth.uid()) then
    return null;
  end if;

  if v_res.resource_type = 'bracket' then
    select * into v_bracket from public.brackets where id = v_res.resource_id;
    if not found then return null; end if;
    return jsonb_build_object(
      'slug', v_res.slug,
      'resourceType', 'bracket',
      'resourceId', v_bracket.id,
      'visibility', v_bracket.visibility,
      'isArchived', v_bracket.is_archived,
      'isOwner', (v_bracket.creator_id = auth.uid()),
      'name', v_bracket.name,
      'description', v_bracket.description,
      'format', v_bracket.format,
      'version', v_bracket.version,
      'stateJson', v_bracket.state_json,
      'updatedAt', v_bracket.updated_at
    );
  else
    select * into v_wheel from public.spin_wheels where id = v_res.resource_id;
    if not found then return null; end if;

    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'label', label, 'position', position, 'isActive', is_active) order by position asc), '[]'::jsonb)
      into v_entries from public.spin_entries where wheel_id = v_wheel.id and is_active = true;

    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'winnerLabel', winner_label, 'prizeLabel', prize_label, 'isRedraw', is_redraw, 'spunAt', spun_at) order by spun_at desc), '[]'::jsonb)
      into v_results from (select * from public.spin_results where wheel_id = v_wheel.id order by spun_at desc limit 25) sub;

    return jsonb_build_object(
      'slug', v_res.slug,
      'resourceType', 'spin',
      'resourceId', v_wheel.id,
      'visibility', v_wheel.visibility,
      'isArchived', v_wheel.is_archived,
      'isOwner', (v_wheel.creator_id = auth.uid()),
      'title', v_wheel.title,
      'prizeLabel', v_wheel.prize_label,
      'allowRepeatWinners', v_wheel.allow_repeat_winners,
      'isSpinning', v_wheel.is_spinning,
      'lastSpinStartedAt', v_wheel.last_spin_started_at,
      'entries', v_entries,
      'results', v_results,
      'updatedAt', v_wheel.updated_at
    );
  end if;
end;
$$;

grant execute on function public.resolve_shared_resource(text) to anon, authenticated;

-- 6. Fix reserve_shared_slug to VERIFY caller owns the underlying bracket/spin wheel + is linked member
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
    'winners','contest','contests','bracket','brackets','spin','spins',
    'auth','admin','login','logout','privacy','terms','account','profile',
    'tickets','support','api','assets','frames','my-brackets','my-tickets'
  ];
  v_owns boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if not public.is_linked_member(v_uid) and not public.is_super_admin(v_uid) then
    raise exception 'Linked member account required to publish custom URLs';
  end if;
  if v_clean !~ '^[a-z0-9][a-z0-9-]{2,60}[a-z0-9]$' then
    raise exception 'Slug must be 4-62 lowercase letters, numbers, or hyphens';
  end if;
  if v_clean = any(v_reserved) then
    raise exception 'That URL slug is reserved by NOVA BLAZE';
  end if;

  if p_resource_type = 'bracket' then
    select exists(select 1 from public.brackets where id = p_resource_id and creator_id = v_uid) into v_owns;
  elsif p_resource_type = 'spin' then
    select exists(select 1 from public.spin_wheels where id = p_resource_id and creator_id = v_uid) into v_owns;
  else
    raise exception 'Unsupported resource type';
  end if;

  if not v_owns then
    raise exception 'Forbidden: you do not own this resource';
  end if;

  insert into public.shared_resources (slug, resource_type, resource_id, creator_id, visibility)
  values (v_clean, p_resource_type, p_resource_id, v_uid, p_visibility);

  if p_resource_type = 'bracket' then
    update public.brackets set slug = v_clean, visibility = p_visibility, updated_at = now() where id = p_resource_id;
  else
    update public.spin_wheels set slug = v_clean, visibility = p_visibility, updated_at = now() where id = p_resource_id;
  end if;

  return v_clean;
end;
$$;

-- 7. Update request_claim_ticket to use configured entitlement deadline (no forced 48h window)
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
  if v_uid is null then raise exception 'Authentication required'; end if;
  if not public.is_verified_member(v_uid) then
    raise exception 'Verified Plato ownership is required to claim official prizes';
  end if;
  if p_idempotency_key is null or length(trim(p_idempotency_key)) < 8 then
    raise exception 'Valid idempotency key required';
  end if;

  select * into v_existing from public.claim_tickets where idempotency_key = p_idempotency_key and user_id = v_uid;
  if found then return v_existing; end if;

  select * into v_ent from public.reward_entitlements where id = p_entitlement_id for update;
  if not found then raise exception 'Reward entitlement not found'; end if;
  if v_ent.user_id <> v_uid then raise exception 'Forbidden: reward belongs to another account'; end if;
  if v_ent.lifecycle_status <> 'ELIGIBLE' then raise exception 'Reward is not eligible for claim'; end if;
  if v_ent.expires_at is not null and now() > v_ent.expires_at then
    update public.reward_entitlements set lifecycle_status = 'EXPIRED', updated_at = now() where id = p_entitlement_id;
    raise exception 'Reward claim window has expired';
  end if;

  v_code := 'NB-' || upper(encode(gen_random_bytes(5), 'hex'));
  update public.reward_entitlements set lifecycle_status = 'CLAIM_REQUESTED', updated_at = now() where id = p_entitlement_id;

  insert into public.claim_tickets (entitlement_id, user_id, ticket_code, idempotency_key, status, expires_at)
  values (p_entitlement_id, v_uid, v_code, p_idempotency_key, 'CLAIM_REQUESTED', v_ent.expires_at)
  returning * into v_ticket;

  insert into public.claim_transactions (ticket_id, from_status, to_status, actor_id, note)
  values (v_ticket.id, 'ELIGIBLE', 'CLAIM_REQUESTED', v_uid, 'Verified member requested prize claim');

  return v_ticket;
end;
$$;

-- 8. Full No-Code Website CMS, Themes, Media Library, Announcements & Site Settings
create table if not exists public.cms_pages (
  page_key text primary key,
  title text not null,
  draft_json jsonb not null default '{}'::jsonb,
  published_json jsonb not null default '{}'::jsonb,
  status text not null default 'published' check (status in ('draft', 'scheduled', 'published', 'archived')),
  revision integer not null default 1 check (revision >= 1),
  scheduled_for timestamptz,
  updated_by uuid references public.profiles(id),
  published_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.cms_revisions (
  id uuid primary key default gen_random_uuid(),
  page_key text not null references public.cms_pages(page_key) on delete cascade,
  revision integer not null,
  content_json jsonb not null,
  editor_id uuid references public.profiles(id),
  action text not null check (action in ('draft', 'publish', 'rollback')),
  created_at timestamptz not null default now()
);

create table if not exists public.site_themes (
  id text primary key default 'default',
  name text not null default 'Nova Blaze Official',
  draft_tokens jsonb not null default '{}'::jsonb,
  published_tokens jsonb not null default '{}'::jsonb,
  revision integer not null default 1,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'general',
  storage_path text not null unique,
  public_url text not null,
  alt_text text not null default '',
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  width integer,
  height integer,
  is_archived boolean not null default false,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  link_url text,
  placement text not null default 'banner' check (placement in ('banner', 'news', 'tournament', 'maintenance')),
  is_pinned boolean not null default false,
  is_published boolean not null default false,
  publish_at timestamptz,
  expires_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.staff_directory (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  public_title text not null,
  tier text not null default 'STAFF',
  bio text not null default '',
  avatar_url text,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  is_archived boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.sponsor_directory (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  subtitle text not null default '',
  tier text not null default 'partner' check (tier in ('title', 'partner')),
  logo_url text,
  link_url text,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value_json jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.feature_flags (
  key text primary key,
  label text not null,
  enabled boolean not null default true,
  maintenance_message text not null default '',
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

insert into public.feature_flags (key, label, enabled) values
  ('account_linking', 'Plato Account Linking', true),
  ('event_registration', 'Event Registration', true),
  ('bracket_creation', 'Bracket Creation', true),
  ('spin_creation', 'Spin Wheel Creation', true),
  ('contest_submissions', 'Contest Submissions', true),
  ('contest_voting', 'Contest Voting', true),
  ('community_forms', 'Ordinary Community Forms', true),
  ('prize_claims', 'Prize Claims', true)
on conflict do nothing;

-- 9. Complete Ticket System (9 Categories + Builder + Private Messages + Admin-Only Notes)
create table if not exists public.ticket_categories (
  slug text primary key,
  label text not null,
  description text not null default '',
  requires_member boolean not null default true,
  requires_verified boolean not null default false,
  fields_schema jsonb not null default '[]'::jsonb,
  is_enabled boolean not null default true,
  sort_order integer not null default 0
);

insert into public.ticket_categories (slug, label, description, requires_member, requires_verified, sort_order) values
  ('prize-claim', 'Prize Claim', 'Claim verified official tournament rewards', true, true, 1),
  ('staff-application', 'Staff Application', 'Apply to join the NOVA BLAZE staff team', true, false, 2),
  ('sponsorship', 'Sponsorship', 'Sponsor an upcoming NOVA BLAZE event', true, false, 3),
  ('suggestions', 'Ideas & Suggestions', 'Share ideas to improve NOVA BLAZE', true, false, 4),
  ('player-report', 'Player Report', 'Report rule violations or misconduct', true, false, 5),
  ('general-support', 'General Support', 'Get help with community features', true, false, 6),
  ('account-help', 'Account Help', 'Account linking, recovery, or security support', false, false, 7),
  ('appeal', 'Appeal', 'Appeal a moderation or restriction decision', false, false, 8),
  ('bug-report', 'Bug Report', 'Report a website or tool issue', false, false, 9)
on conflict do nothing;

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  category_slug text not null references public.ticket_categories(slug),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  form_answers jsonb not null default '{}'::jsonb,
  entitlement_id uuid references public.reward_entitlements(id) on delete set null,
  status text not null default 'OPEN' check (status in ('OPEN', 'IN_REVIEW', 'AWAITING_USER', 'AWAITING_STAFF', 'RESOLVED', 'CLOSED')),
  priority text not null default 'NORMAL' check (priority in ('LOW', 'NORMAL', 'HIGH', 'URGENT')),
  assigned_admin_id uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  is_staff_reply boolean not null default false,
  body text not null,
  attachment_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.ticket_internal_notes (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  note text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.contest_judge_decisions (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests(id) on delete cascade,
  entry_id uuid not null references public.contest_entries(id) on delete cascade,
  judge_id uuid not null references public.profiles(id),
  note text not null default '',
  decided_at timestamptz not null default now(),
  unique (contest_id)
);

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  route_path text not null,
  created_at timestamptz not null default now()
);

-- RLS on all new V3 tables (default-deny)
alter table public.cms_pages enable row level security;
alter table public.cms_revisions enable row level security;
alter table public.site_themes enable row level security;
alter table public.media_assets enable row level security;
alter table public.announcements enable row level security;
alter table public.staff_directory enable row level security;
alter table public.sponsor_directory enable row level security;
alter table public.site_settings enable row level security;
alter table public.feature_flags enable row level security;
alter table public.ticket_categories enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.ticket_internal_notes enable row level security;
alter table public.contest_judge_decisions enable row level security;
alter table public.analytics_events enable row level security;

-- Public read of published content ONLY (drafts never leak!)
create policy "cms_pages_public_published" on public.cms_pages
  for select using (status = 'published' or public.is_super_admin(auth.uid()));
create policy "cms_pages_admin_all" on public.cms_pages
  for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

create policy "cms_revisions_admin_all" on public.cms_revisions
  for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

create policy "site_themes_public_read" on public.site_themes for select using (true);
create policy "site_themes_admin_all" on public.site_themes
  for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

create policy "media_assets_public_read" on public.media_assets
  for select using (is_archived = false or public.is_super_admin(auth.uid()));
create policy "media_assets_admin_all" on public.media_assets
  for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

create policy "announcements_public_published" on public.announcements
  for select using (
    (is_published = true and (publish_at is null or publish_at <= now()) and (expires_at is null or expires_at > now()))
    or public.is_super_admin(auth.uid())
  );
create policy "announcements_admin_all" on public.announcements
  for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

create policy "staff_directory_public_read" on public.staff_directory
  for select using ((is_visible = true and is_archived = false) or public.is_super_admin(auth.uid()));
create policy "staff_directory_admin_all" on public.staff_directory
  for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

create policy "sponsor_directory_public_read" on public.sponsor_directory
  for select using (is_visible = true or public.is_super_admin(auth.uid()));
create policy "sponsor_directory_admin_all" on public.sponsor_directory
  for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

create policy "site_settings_public_read" on public.site_settings for select using (true);
create policy "site_settings_admin_all" on public.site_settings
  for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

create policy "feature_flags_public_read" on public.feature_flags for select using (true);
create policy "feature_flags_admin_all" on public.feature_flags
  for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

create policy "ticket_categories_public_read" on public.ticket_categories
  for select using (is_enabled = true or public.is_super_admin(auth.uid()));
create policy "ticket_categories_admin_all" on public.ticket_categories
  for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

-- Private tickets: strictly owner or Super Admin
create policy "tickets_select_self_or_admin" on public.tickets
  for select using (auth.uid() = user_id or public.is_super_admin(auth.uid()));
create policy "tickets_insert_eligible" on public.tickets
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.ticket_categories tc
      where tc.slug = category_slug
        and tc.is_enabled = true
        and (not tc.requires_member or public.is_linked_member(auth.uid()))
        and (not tc.requires_verified or public.is_verified_member(auth.uid()))
    )
  );
create policy "tickets_update_admin" on public.tickets
  for update using (public.is_super_admin(auth.uid()));

create policy "ticket_messages_select_private" on public.ticket_messages
  for select using (
    exists (select 1 from public.tickets t where t.id = ticket_id and (t.user_id = auth.uid() or public.is_super_admin(auth.uid())))
  );
create policy "ticket_messages_insert_private" on public.ticket_messages
  for insert with check (
    sender_id = auth.uid()
    and (not is_staff_reply or public.is_super_admin(auth.uid()))
    and exists (select 1 from public.tickets t where t.id = ticket_id and (t.user_id = auth.uid() or public.is_super_admin(auth.uid())))
  );

-- Internal staff notes: strictly Super Admins ONLY (never visible to ordinary users!)
create policy "ticket_internal_notes_admin_only" on public.ticket_internal_notes
  for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

create policy "contest_judge_decisions_public_read" on public.contest_judge_decisions for select using (true);
create policy "contest_judge_decisions_admin_write" on public.contest_judge_decisions
  for all using (public.has_permission(auth.uid(), 'contests:judge'))
  with check (public.has_permission(auth.uid(), 'contests:judge'));

create policy "analytics_events_admin_read" on public.analytics_events
  for select using (public.is_super_admin(auth.uid()));
create policy "analytics_events_insert_auth" on public.analytics_events
  for insert with check (auth.uid() is not null);
