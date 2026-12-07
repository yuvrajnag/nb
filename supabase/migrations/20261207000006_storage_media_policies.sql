-- ============================================================================
-- NOVA BLAZE — Storage RLS Policies for CMS Media Library & Contest Entries
-- Ensures Super Admins can upload/update/delete auto-converted WebP assets
-- in the public `media` bucket, and linked members can upload contest images.
-- ============================================================================

-- Ensure buckets exist and remain public for fast CDN image delivery
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media', 'media', true, 10485760, array['image/webp', 'image/png', 'image/jpeg', 'image/gif']),
  ('contest-entries', 'contest-entries', true, 10485760, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public read access for media & contest-entries
drop policy if exists "media_public_read" on storage.objects;
create policy "media_public_read" on storage.objects
  for select
  using (bucket_id in ('media', 'contest-entries'));

-- Super Admins can upload, replace, and delete in `media`
drop policy if exists "media_admin_insert" on storage.objects;
create policy "media_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.is_super_admin(auth.uid()));

drop policy if exists "media_admin_update" on storage.objects;
create policy "media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and public.is_super_admin(auth.uid()))
  with check (bucket_id = 'media' and public.is_super_admin(auth.uid()));

drop policy if exists "media_admin_delete" on storage.objects;
create policy "media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.is_super_admin(auth.uid()));

-- Linked members and Super Admins can upload contest entries into `contest-entries`
drop policy if exists "contest_entries_member_insert" on storage.objects;
create policy "contest_entries_member_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'contest-entries'
    and (public.is_linked_member(auth.uid()) or public.is_super_admin(auth.uid()))
  );

drop policy if exists "contest_entries_owner_or_admin_delete" on storage.objects;
create policy "contest_entries_owner_or_admin_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'contest-entries'
    and (owner = auth.uid() or public.is_super_admin(auth.uid()))
  );
