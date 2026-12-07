-- ============================================================================
-- NOVA BLAZE — Direct Account Deletion RPC & Anti-Spam Ticket Guard
-- ============================================================================

-- 1. Self-service direct account deletion/unlink RPC (NO support ticket needed!)
--    Releases the Plato handle, removes linked claims & notifications, resets profile,
--    and logs an audit trail before the client signs out.
create or replace function public.delete_my_account()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prev_handle text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  -- Prevent accidental deletion of the last active Super Admin
  if public.is_super_admin(v_uid) then
    raise exception 'Super Admin accounts must be revoked in admin_registry before deletion.';
  end if;

  select public_display_name into v_prev_handle from public.profiles where id = v_uid;

  -- Release linked Plato identity & claims so the handle is freed
  delete from public.linked_identity_claims where user_id = v_uid;
  delete from public.plato_identities where user_id = v_uid;
  delete from public.verification_challenges where user_id = v_uid;
  delete from public.notifications where user_id = v_uid;

  -- Reset profile & downgrade role back to WATCHER
  update public.profiles
  set
    public_display_name = 'UNKNOWN',
    avatar_url = null,
    link_status = 'UNLINKED',
    level = null,
    xp = 0,
    rank_title = null,
    updated_at = now()
  where id = v_uid;

  update public.user_roles
  set role = 'WATCHER', assigned_at = now()
  where user_id = v_uid;

  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (
    v_uid,
    'self_account_deleted',
    'profiles',
    v_uid::text,
    jsonb_build_object('previous_handle', coalesce(v_prev_handle, 'UNKNOWN'))
  );

  return true;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- 2. Server-side anti-spam guard on tickets:
--    * Max 1 open ticket per category per user at a time (excluding admins)
--    * Minimum 60-second cooldown between new tickets
create or replace function public.guard_ticket_spam()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_open_count integer;
  v_recent_count integer;
begin
  if public.is_super_admin(new.user_id) then
    return new;
  end if;

  select count(*) into v_open_count
  from public.tickets
  where user_id = new.user_id
    and category_slug = new.category_slug
    and status in ('OPEN', 'IN_REVIEW', 'AWAITING_STAFF');

  if v_open_count >= 1 then
    raise exception 'You already have an open ticket in this category. Reply to your existing ticket instead.';
  end if;

  select count(*) into v_recent_count
  from public.tickets
  where user_id = new.user_id
    and created_at > now() - interval '60 seconds';

  if v_recent_count >= 1 then
    raise exception 'Please wait 60 seconds before submitting another ticket.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_ticket_spam on public.tickets;
create trigger trg_guard_ticket_spam
  before insert on public.tickets
  for each row execute function public.guard_ticket_spam();
