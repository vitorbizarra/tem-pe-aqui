-- Proves that the exact point (plants.location) never reaches anyone other
-- than the owner or an admin, and that public_location is drawn once and stays
-- stable.
begin;
create extension if not exists pgtap with schema extensions;
select plan(36);

-- Start from an empty plants table (rolled back at the end) so local sample
-- data from seed.dev.sql cannot affect counts or ordering.
delete from public.plants;

-- Users: owner, other, admin ---------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-4000-8000-000000000001', 'owner@test.local', '{"full_name": "Owner Test"}'),
  ('a0000000-0000-4000-8000-000000000002', 'other@test.local', '{}'),
  ('a0000000-0000-4000-8000-000000000003', 'admin@test.local', '{}');
update public.profiles set role = 'admin' where id = 'a0000000-0000-4000-8000-000000000003';

insert into storage.objects (bucket_id, name, owner_id) values
  ('plant-photos', 'f0000000-0000-4000-8000-000000000001.webp', 'a0000000-0000-4000-8000-000000000001'),
  ('plant-photos', 'f0000000-0000-4000-8000-000000000002.webp', 'a0000000-0000-4000-8000-000000000001');

create temp table ids (name text primary key, id uuid, lat double precision, lng double precision);
grant all on ids to public;

-- Owner registers one approximate and one exact plant ---------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

insert into ids (name, id) select 'approx', public.create_plant(
  (select id from public.species where main_common_name = 'Arruda'),
  -23.5505, -46.6333, 'approximate', true, 'quintal', array['f0000000-0000-4000-8000-000000000001.webp']);
insert into ids (name, id) select 'exact', public.create_plant(
  (select id from public.species where main_common_name = 'Boldo'),
  -23.5600, -46.6400, 'exact', false, null, array['f0000000-0000-4000-8000-000000000002.webp']);

reset role;

-- Store the public point (as postgres) to compare later.
update ids set
  lat = extensions.st_y(p.public_location::extensions.geometry),
  lng = extensions.st_x(p.public_location::extensions.geometry)
from public.plants p where p.id = ids.id;

-- Public point generation ---------------------------------------------------------------
select ok(
  (select extensions.st_distance(location, public_location) between 100 and 250
   from public.plants where id = (select id from ids where name = 'approx')),
  'approximate plant: public point is 100 to 250 m from the exact one'
);

select ok(
  (select extensions.st_equals(location::extensions.geometry, public_location::extensions.geometry)
   from public.plants where id = (select id from ids where name = 'exact')),
  'exact plant: public point is the exact point'
);

-- 300 draws: all within range.
insert into public.plants (species_id, created_by, location, precision)
select
  (select id from public.species where main_common_name = 'Arruda'),
  'a0000000-0000-4000-8000-000000000001',
  extensions.st_setsrid(extensions.st_makepoint(-46.6 + random() * 0.1, -23.5 - random() * 0.1), 4326)::extensions.geography,
  'approximate'
from generate_series(1, 300);

select ok(
  (select bool_and(extensions.st_distance(location, public_location) between 99.9 and 250.1)
   from public.plants where precision = 'approximate'),
  '300 approximate draws all land between 100 and 250 m'
);

select ok(
  (select count(distinct extensions.st_astext(public_location)) = 301
   from public.plants where precision = 'approximate'),
  'each approximate plant gets its own offset'
);

delete from public.plants where precision = 'approximate' and id <> (select id from ids where name = 'approx');

-- Anon ------------------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select throws_ok('select * from public.plants', '42501', null, 'anon cannot read the plants table');
select throws_ok('select location from public.plants', '42501', null, 'anon cannot read the location column');
select throws_ok('select * from public.plant_reports', '42501', null, 'anon cannot read plant_reports');
select throws_ok('select * from public.profiles', '42501', null, 'anon cannot read profiles');
select throws_ok('select * from public.my_plants()', '42501', null, 'anon cannot call my_plants');
select throws_ok(
  $$select public.create_plant(gen_random_uuid(), 0, 0, 'exact', false, null, array['x'])$$,
  '42501', null, 'anon cannot call create_plant'
);

select results_eq(
  $$select lat, lng from public.get_plant((select id from ids where name = 'approx'))$$,
  $$select lat, lng from ids where name = 'approx'$$,
  'get_plant returns the public point, not the exact one'
);

select results_eq(
  $$select lat, lng from public.get_plant((select id from ids where name = 'approx'))$$,
  $$select lat, lng from public.get_plant((select id from ids where name = 'approx'))$$,
  'get_plant always returns the same point (no new draw per query)'
);

select results_eq(
  $$select lat, lng from public.plants_in_bbox(-24, -47, -23, -46) where id = (select id from ids where name = 'approx')$$,
  $$select lat, lng from ids where name = 'approx'$$,
  'plants_in_bbox returns the public point'
);

select results_eq(
  $$select lat, lng from public.nearby_plants(null, -23.5505, -46.6333) where id = (select id from ids where name = 'approx')$$,
  $$select lat, lng from ids where name = 'approx'$$,
  'nearby_plants returns the public point'
);

select ok(
  (select distance_m between 100 and 250
   from public.nearby_plants(null, -23.5505, -46.6333) where id = (select id from ids where name = 'approx')),
  'nearby_plants measures distance to the public point (querying from the exact point is not 0 m)'
);

select is(
  (select is_owner from public.get_plant((select id from ids where name = 'approx'))),
  false,
  'anon is not the owner'
);

-- Other user ------------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';

select is((select count(*) from public.plants), 0::bigint, 'another user sees no rows in plants');
select is((select count(*) from public.my_plants()), 0::bigint, 'my_plants is empty for another user');
select is(
  (select count(*) from public.profiles where id = 'a0000000-0000-4000-8000-000000000001'),
  0::bigint,
  'another user cannot read the owner profile'
);

update public.plants set notes = 'hijacked' where id = (select id from ids where name = 'approx');
reset role;
select is(
  (select notes from public.plants where id = (select id from ids where name = 'approx')),
  'quintal',
  'another user cannot change the owner plant'
);

-- Owner -----------------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select is((select count(*) from public.plants), 2::bigint, 'owner sees own plants');
select isnt((select location from public.plants where id = (select id from ids where name = 'approx')), null, 'owner reads the exact location');
select is((select count(*) from public.my_plants()), 2::bigint, 'my_plants returns the owner plants');
select ok(
  (select abs(lat - (-23.5505)) < 1e-9 and abs(lng - (-46.6333)) < 1e-9
   from public.my_plants() where id = (select id from ids where name = 'approx')),
  'my_plants returns the exact point to the owner'
);
select is(
  (select is_owner from public.get_plant((select id from ids where name = 'approx'))),
  true,
  'get_plant flags is_owner for the owner'
);

select throws_ok(
  $$update public.plants set public_location = location where id = (select id from ids where name = 'approx')$$,
  '42501', null, 'owner cannot write public_location directly'
);
select throws_ok(
  $$update public.plants set created_by = 'a0000000-0000-4000-8000-000000000002' where id = (select id from ids where name = 'approx')$$,
  '42501', null, 'owner cannot change created_by'
);

update public.plants set notes = 'quintal da frente' where id = (select id from ids where name = 'approx');
reset role;
select results_eq(
  $$select extensions.st_y(public_location::extensions.geometry), extensions.st_x(public_location::extensions.geometry)
    from public.plants where id = (select id from ids where name = 'approx')$$,
  $$select lat, lng from ids where name = 'approx'$$,
  'editing notes does not draw a new public point'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
update public.plants
set location = extensions.st_setsrid(extensions.st_makepoint(-46.70, -23.60), 4326)::extensions.geography
where id = (select id from ids where name = 'approx');
reset role;

select ok(
  (select extensions.st_distance(location, public_location) between 100 and 250
     and extensions.st_distance(public_location,
           extensions.st_setsrid(extensions.st_makepoint((select lng from ids where name = 'approx'), (select lat from ids where name = 'approx')), 4326)::extensions.geography) > 1000
   from public.plants where id = (select id from ids where name = 'approx')),
  'changing the location draws a new public point around the new location'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
update public.plants set precision = 'exact' where id = (select id from ids where name = 'approx');
reset role;
select ok(
  (select extensions.st_equals(location::extensions.geometry, public_location::extensions.geometry)
   from public.plants where id = (select id from ids where name = 'approx')),
  'switching to exact makes the public point equal the exact one'
);

-- Admin -----------------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select is((select count(*) from public.plants), 2::bigint, 'admin sees all plants');
reset role;

-- Signatures: no exposed function returns location or created_by ------------------------
select is(
  (select count(*)::integer from pg_proc p
   where p.pronamespace = 'public'::regnamespace
     and p.prokind = 'f'
     and p.proname <> 'my_plants'
     and ('location' = any (coalesce(p.proargnames, '{}')) or 'created_by' = any (coalesce(p.proargnames, '{}')))),
  0,
  'no public RPC (except my_plants, which is security invoker) has location/created_by in its output'
);

select is(
  (select prosecdef from pg_proc where oid = 'public.my_plants()'::regprocedure),
  false,
  'my_plants is security invoker (relies on RLS)'
);

select ok(
  (select bool_and(p.prosecdef)
   from pg_proc p
   where p.oid in (
     'public.search_species(text)'::regprocedure,
     'public.nearby_plants(uuid, double precision, double precision, integer, integer, text)'::regprocedure,
     'public.plants_in_bbox(double precision, double precision, double precision, double precision, uuid, text)'::regprocedure,
     'public.get_plant(uuid)'::regprocedure
   )),
  'public read RPCs are security definer'
);

select ok(
  (select bool_and(exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%'))
   from pg_proc p
   where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace) and p.prosecdef),
  'every security definer function pins search_path'
);

select is(
  (select count(*)::integer from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and not c.relrowsecurity),
  0,
  'RLS is enabled on every table in the public schema'
);

select * from finish();
rollback;
