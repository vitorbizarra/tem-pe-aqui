-- Plant registration (create_plant), photos and limits.
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

-- Start from an empty plants table (rolled back at the end) so local sample
-- data from seed.dev.sql cannot affect counts or ordering.
delete from public.plants;

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'owner@test.local'),
  ('a0000000-0000-4000-8000-000000000002', 'other@test.local'),
  ('a0000000-0000-4000-8000-000000000003', 'admin@test.local');
update public.profiles set role = 'admin' where id = 'a0000000-0000-4000-8000-000000000003';

-- 10 owner photos (f...01 to f...10), 1 from the other user (f...99), 7 admin photos (e...01 to e...07).
insert into storage.objects (bucket_id, name, owner_id)
select 'plant-photos', format('f0000000-0000-4000-8000-%s.webp', lpad(i::text, 12, '0')), 'a0000000-0000-4000-8000-000000000001'
from generate_series(1, 10) i;
insert into storage.objects (bucket_id, name, owner_id) values
  ('plant-photos', 'f0000000-0000-4000-8000-000000000099.webp', 'a0000000-0000-4000-8000-000000000002');
insert into storage.objects (bucket_id, name, owner_id)
select 'plant-photos', format('e0000000-0000-4000-8000-%s.webp', lpad(i::text, 12, '0')), 'a0000000-0000-4000-8000-000000000003'
from generate_series(1, 7) i;

create temp table ids (name text primary key, id uuid);
grant all on ids to public;

-- A pending species to test rejection.
insert into public.species (main_common_name, status) values ('Pendente de teste', 'pending');

set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

-- Validation -------------------------------------------------------------------------------
select throws_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Arruda'), -23.5, -46.6, 'exact', false, null, '{}')$$,
  '22023', 'Envie de 1 a 3 fotos.', 'a photo is required'
);
select throws_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Arruda'), -23.5, -46.6, 'exact', false, null,
    array['f0000000-0000-4000-8000-000000000001.webp', 'f0000000-0000-4000-8000-000000000002.webp',
          'f0000000-0000-4000-8000-000000000003.webp', 'f0000000-0000-4000-8000-000000000004.webp'])$$,
  '22023', 'Envie de 1 a 3 fotos.', 'at most 3 photos'
);
select throws_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Arruda'), -23.5, -46.6, 'exact', false, null,
    array['f0000000-0000-4000-8000-000000000001.webp', 'f0000000-0000-4000-8000-000000000001.webp'])$$,
  '22023', 'Fotos repetidas.', 'rejects duplicate photos'
);
select throws_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Arruda'), -23.5, -46.6, 'exact', false, null,
    array['f0000000-0000-4000-8000-000000000099.webp'])$$,
  '22023', null, 'rejects a photo uploaded by another user'
);
select throws_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Arruda'), -23.5, -46.6, 'exact', false, null,
    array['f0000000-0000-4000-8000-000000000555.webp'])$$,
  '22023', null, 'rejects a photo that does not exist in Storage'
);
select throws_ok(
  $$select public.create_plant(gen_random_uuid(), -23.5, -46.6, 'exact', false, null, array['f0000000-0000-4000-8000-000000000001.webp'])$$,
  '22023', 'Espécie inválida ou ainda não aprovada.', 'unknown species'
);
reset role;
insert into ids select 'pending', id from public.species where main_common_name = 'Pendente de teste';
set local role authenticated;
select throws_ok(
  $$select public.create_plant((select id from ids where name = 'pending'), -23.5, -46.6, 'exact', false, null, array['f0000000-0000-4000-8000-000000000001.webp'])$$,
  '22023', 'Espécie inválida ou ainda não aprovada.', 'pending species cannot receive plants'
);
select throws_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Arruda'), -95, -46.6, 'exact', false, null, array['f0000000-0000-4000-8000-000000000001.webp'])$$,
  '22023', 'Localização inválida.', 'latitude out of range'
);
select throws_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Arruda'), -23.5, -46.6, 'mais ou menos', false, null, array['f0000000-0000-4000-8000-000000000001.webp'])$$,
  '22023', 'Precisão inválida.', 'invalid precision'
);
select throws_ok(
  $$insert into public.plants (species_id, created_by, location, public_location)
    values ((select id from public.species limit 1), 'a0000000-0000-4000-8000-000000000001', 'SRID=4326;POINT(0 0)', 'SRID=4326;POINT(0 0)')$$,
  '42501', null, 'direct insert into plants is denied (create_plant only)'
);

-- Valid registration -------------------------------------------------------------------------
insert into ids select 'p1', public.create_plant(
  (select id from public.species where main_common_name = 'Arruda'), -23.5, -46.6, 'exact', false, '  perto do portão  ',
  array['f0000000-0000-4000-8000-000000000001.webp', 'f0000000-0000-4000-8000-000000000002.webp']);

select is(
  (select photo_paths from public.get_plant((select id from ids where name = 'p1'))),
  array['f0000000-0000-4000-8000-000000000001.webp', 'f0000000-0000-4000-8000-000000000002.webp'],
  'photos are stored in the order sent'
);
select is((select notes from public.plants where id = (select id from ids where name = 'p1')), 'perto do portão', 'notes are trimmed');
select is((select created_by from public.plants where id = (select id from ids where name = 'p1')),
  'a0000000-0000-4000-8000-000000000001'::uuid, 'created_by is the signed-in user');

select throws_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Arruda'), -23.5, -46.6, 'exact', false, null, array['f0000000-0000-4000-8000-000000000001.webp'])$$,
  '22023', null, 'a photo already used by another plant is rejected'
);

-- Extra photos -------------------------------------------------------------------------------
insert into public.plant_photos (plant_id, storage_path)
values ((select id from ids where name = 'p1'), 'f0000000-0000-4000-8000-000000000003.webp');
select is((select count(*) from public.plant_photos where plant_id = (select id from ids where name = 'p1')), 3::bigint, 'owner adds a 3rd photo');

select throws_ok(
  $$insert into public.plant_photos (plant_id, storage_path) values ((select id from ids where name = 'p1'), 'f0000000-0000-4000-8000-000000000004.webp')$$,
  '23514', 'Cada pé pode ter no máximo 3 fotos.', 'a 4th photo is rejected'
);

delete from public.plant_photos where storage_path in (
  'f0000000-0000-4000-8000-000000000002.webp', 'f0000000-0000-4000-8000-000000000003.webp');
select throws_ok(
  $$delete from public.plant_photos where storage_path = 'f0000000-0000-4000-8000-000000000001.webp'$$,
  '23514', 'O pé precisa ter pelo menos uma foto.', 'the last photo cannot be deleted'
);

set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select throws_ok(
  $$insert into public.plant_photos (plant_id, storage_path) values ((select id from ids where name = 'p1'), 'f0000000-0000-4000-8000-000000000099.webp')$$,
  '42501', null, 'another user cannot add a photo to the owner plant'
);

-- Limit of 5 per 24 h ------------------------------------------------------------------------
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select lives_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Boldo'), -23.5, -46.6, 'exact', false, null, array[format('f0000000-0000-4000-8000-%s.webp', lpad(i::text, 12, '0'))])
    from generate_series(5, 8) i$$,
  'owner registers up to 5 plants in 24 h'
);
select is((select count(*) from public.plants where created_by = 'a0000000-0000-4000-8000-000000000001'), 5::bigint, 'owner has 5 plants');
select throws_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Boldo'), -23.5, -46.6, 'exact', false, null, array['f0000000-0000-4000-8000-000000000009.webp'])$$,
  'P0001', 'Você atingiu o limite de 5 cadastros a cada 24 horas.', 'the 6th registration within 24 h is rejected'
);

reset role;
update public.plants set created_at = now() - interval '25 hours'
where id = (select id from ids where name = 'p1');
set local role authenticated;
select lives_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Boldo'), -23.5, -46.6, 'exact', false, null, array['f0000000-0000-4000-8000-000000000009.webp'])$$,
  'a registration older than 24 h does not count toward the limit'
);

set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select lives_ok(
  $$select public.create_plant((select id from public.species where main_common_name = 'Boldo'), -23.5, -46.6, 'exact', false, null, array[format('e0000000-0000-4000-8000-%s.webp', lpad(i::text, 12, '0'))])
    from generate_series(1, 7) i$$,
  'admin has no daily limit'
);

select * from finish();
rollback;
