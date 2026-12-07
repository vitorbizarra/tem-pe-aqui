-- nearby_plants and plants_in_bbox: ordering, distance, filters, limits and
-- visibility by status.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- Start from an empty plants table (rolled back at the end) so local sample
-- data from seed.dev.sql cannot affect counts or ordering.
delete from public.plants;

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'owner@test.local');

create temp table ids (name text primary key, id uuid);
grant all on ids to public;

-- Exact plants around origin (-23.55, -46.63). 0.001 degree of latitude ≈ 111 m.
with input (name, species, lat, lng, status) as (
  values
    ('a', 'Arruda', -23.549, -46.63, 'active'),
    ('e', 'Arruda', -23.548, -46.63, 'uncertain'),
    ('c', 'Boldo', -23.545, -46.63, 'active'),
    ('b', 'Arruda', -23.540, -46.63, 'active'),
    ('d', 'Arruda', -23.450, -46.63, 'active'),
    ('removed', 'Arruda', -23.5495, -46.63, 'removed'),
    ('review', 'Arruda', -23.5496, -46.63, 'under_review')
),
inserted as (
  insert into public.plants (species_id, created_by, location, precision, status)
  select
    (select id from public.species s where s.main_common_name = input.species),
    'a0000000-0000-4000-8000-000000000001',
    extensions.st_setsrid(extensions.st_makepoint(input.lng, input.lat), 4326)::extensions.geography,
    'exact',
    input.status
  from input
  returning id, extensions.st_y(location::extensions.geometry) as lat
)
insert into ids (name, id)
select input.name, inserted.id from inserted join input on input.lat = inserted.lat;

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

-- nearby_plants --------------------------------------------------------------------------
select results_eq(
  $$select id from public.nearby_plants((select id from public.species where main_common_name = 'Arruda'), -23.55, -46.63)$$,
  $$select id from ids where name in ('a', 'e', 'b') order by array_position(array['a', 'e', 'b'], name)$$,
  'filters by species and sorts by distance; skips removed, under review and out of radius'
);
select ok(
  (select distance_m between 105 and 117 from public.nearby_plants(null, -23.55, -46.63) where id = (select id from ids where name = 'a')),
  'distance is in meters'
);
select results_eq(
  $$select id from public.nearby_plants(null, -23.55, -46.63)$$,
  $$select id from ids where name in ('a', 'e', 'c', 'b') order by array_position(array['a', 'e', 'c', 'b'], name)$$,
  'no species filter returns every species'
);
select is(
  (select status from public.nearby_plants(null, -23.55, -46.63) where id = (select id from ids where name = 'e')),
  'uncertain',
  'uncertain plant is listed with its status'
);
select ok(
  (select count(*) = 5 from public.nearby_plants(null, -23.55, -46.63, 20000)),
  'larger radius reaches the far plant'
);
select is((select count(*) from public.nearby_plants(null, -23.55, -46.63, 5000, 2)), 2::bigint, 'max_results limits the result');
select is((select count(*) from public.nearby_plants(null, -23.55, -46.63, 5000, 1000)), 4::bigint, 'max_results above the cap is clamped, not an error');
select is((select count(*) from public.nearby_plants(null, -23.55, -46.63, 5000, 20, 'fruta')), 0::bigint, 'tag filter: no fruit nearby');
select results_eq(
  $$select id from public.nearby_plants(null, -23.55, -46.63, 5000, 20, 'cha')$$,
  $$select id from ids where name = 'c'$$,
  'tag filter: only Boldo is tagged tea'
);
select is((select count(*) from public.nearby_plants(null, 100, -46.63)), 0::bigint, 'invalid origin returns nothing');

-- plants_in_bbox -------------------------------------------------------------------------
select is((select count(*) from public.plants_in_bbox(-23.56, -46.64, -23.53, -46.62)), 4::bigint, 'bbox returns visible plants inside the box');
select is(
  (select count(*) from public.plants_in_bbox(-23.56, -46.64, -23.53, -46.62, (select id from public.species where main_common_name = 'Boldo'))),
  1::bigint,
  'bbox filters by species'
);
select is((select count(*) from public.plants_in_bbox(-23.56, -46.64, -23.53, -46.62, null, 'religioso')), 4::bigint, 'bbox filters by tag');
select is((select count(*) from public.plants_in_bbox(-23.56, -46.64, -23.53, -46.62, null, 'fruta')), 0::bigint, 'bbox tag with no match');
select is((select count(*) from public.plants_in_bbox(-23.53, -46.64, -23.56, -46.62)), 0::bigint, 'inverted bbox returns nothing');

-- get_plant visibility -------------------------------------------------------------------
select is((select count(*) from public.get_plant((select id from ids where name = 'removed'))), 0::bigint, 'anon cannot open a removed plant');
select is((select count(*) from public.get_plant((select id from ids where name = 'review'))), 0::bigint, 'anon cannot open a plant under review');

set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select is((select status from public.get_plant((select id from ids where name = 'review'))), 'under_review', 'owner can still open their plant under review');
select is((select count(*) from public.my_plants()), 6::bigint, 'my_plants hides removed plants');

-- 500 cap ---------------------------------------------------------------------------------
reset role;
insert into public.plants (species_id, created_by, location, precision)
select
  (select id from public.species where main_common_name = 'Manga'),
  'a0000000-0000-4000-8000-000000000001',
  extensions.st_setsrid(extensions.st_makepoint(-46.63 + random() * 0.01, -23.55 + random() * 0.01), 4326)::extensions.geography,
  'exact'
from generate_series(1, 600);
set local role anon;
select is((select count(*) from public.plants_in_bbox(-23.6, -46.7, -23.5, -46.6)), 500::bigint, 'bbox returns at most 500 plants');

select * from finish();
rollback;
