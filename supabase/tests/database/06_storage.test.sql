-- plant-photos bucket: configuration and upload/delete policies.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'owner@test.local'),
  ('a0000000-0000-4000-8000-000000000002', 'other@test.local');

-- Bucket ------------------------------------------------------------------------------------
select is((select public from storage.buckets where id = 'plant-photos'), true, 'bucket is publicly readable');
select is((select file_size_limit from storage.buckets where id = 'plant-photos'), 1048576::bigint, 'bucket limits files to 1 MB');
select is((select allowed_mime_types from storage.buckets where id = 'plant-photos'), array['image/webp'], 'bucket only accepts WebP');

-- Upload policy -----------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('plant-photos', 'f0000000-0000-4000-8000-000000000001.webp', 'a0000000-0000-4000-8000-000000000001')$$,
  'user uploads a file with a random name'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('plant-photos', 'a0000000-0000-4000-8000-000000000001/f0000000-0000-4000-8000-000000000002.webp', 'a0000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'user folder paths are rejected (they would reveal the uploader)'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('plant-photos', 'f0000000-0000-4000-8000-000000000003.webp', 'a0000000-0000-4000-8000-000000000002')$$,
  '42501', null, 'cannot upload on behalf of another user'
);
select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    select 'plant-photos', format('f0000000-0000-4000-8000-%s.webp', lpad(i::text, 12, '0')), 'a0000000-0000-4000-8000-000000000001'
    from generate_series(10, 28) i$$,
  'user uploads up to 20 files in 24 h'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id)
    values ('plant-photos', 'f0000000-0000-4000-8000-000000000099.webp', 'a0000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'the 21st upload within 24 h is rejected'
);

-- Visibility and deletion ------------------------------------------------------------------
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is((select count(*) from storage.objects where bucket_id = 'plant-photos'), 0::bigint, 'another user does not list the owner objects');
reset role;
-- Storage blocks direct SQL deletes (only its API may delete), so check the
-- policy definition here; actual deletion is exercised through the API.
select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and cmd = 'DELETE'
      and qual like '%plant-photos%' and qual like '%owner_id%' and qual like '%auth.uid()%'
  ),
  'delete policy only allows the owner of the object'
);

select * from finish();
rollback;
