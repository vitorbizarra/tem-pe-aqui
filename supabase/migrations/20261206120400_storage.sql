-- Plant photos bucket.
--
-- Public read (direct URL). Files have a random name at the root of the
-- bucket (<uuid>.webp), with no user folder, so the public URL does not link
-- photos to their author. Ownership is checked through owner_id, which
-- Storage itself fills with the uploading user.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('plant-photos', 'plant-photos', true, 1048576, array['image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Anti-spam: at most 20 uploads per user every 24 h.
create function private.recent_upload_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from storage.objects
  where bucket_id = 'plant-photos'
    and owner_id = (select auth.uid())::text
    and created_at > now() - interval '24 hours';
$$;

revoke all on function private.recent_upload_count() from public;
grant execute on function private.recent_upload_count() to authenticated;

create policy "plant-photos: signed-in user uploads with a random name"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'plant-photos'
  and owner_id = (select auth.uid())::text
  and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
  and private.recent_upload_count() < 20
);

create policy "plant-photos: owner can see own objects"
on storage.objects for select
to authenticated
using (bucket_id = 'plant-photos' and owner_id = (select auth.uid())::text);

create policy "plant-photos: owner can delete own objects"
on storage.objects for delete
to authenticated
using (bucket_id = 'plant-photos' and owner_id = (select auth.uid())::text);
