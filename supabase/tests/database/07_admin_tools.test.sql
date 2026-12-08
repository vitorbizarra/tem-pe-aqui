-- Admin tools: review queue, pending species list and species review.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

delete from public.plants;
-- Start without suggestions left in a development database (rolled back at the end).
delete from public.species where status = 'pending';

insert into auth.users (id, email) values
  ('b0000000-0000-4000-8000-000000000001', 'owner@test.local'),
  ('b0000000-0000-4000-8000-000000000002', 'u2@test.local'),
  ('b0000000-0000-4000-8000-000000000003', 'u3@test.local'),
  ('b0000000-0000-4000-8000-000000000004', 'u4@test.local'),
  ('b0000000-0000-4000-8000-000000000009', 'admin@test.local');
update public.profiles set role = 'admin' where id = 'b0000000-0000-4000-8000-000000000009';
update public.profiles set display_name = 'Dona Teste' where id = 'b0000000-0000-4000-8000-000000000002';

create temp table ids (name text primary key, id uuid);
grant all on ids to public;

with inserted as (
  insert into public.plants (species_id, created_by, location, precision)
  values
    ((select id from public.species where main_common_name = 'Arruda'), 'b0000000-0000-4000-8000-000000000001', 'SRID=4326;POINT(-46.63 -23.55)', 'exact'),
    ((select id from public.species where main_common_name = 'Boldo'), 'b0000000-0000-4000-8000-000000000001', 'SRID=4326;POINT(-46.64 -23.56)', 'exact')
  returning id, species_id
)
insert into ids
select case when species_id = (select id from public.species where main_common_name = 'Arruda') then 'hidden' else 'visible' end, id
from inserted;

-- Three distinct users report the first plant as the wrong species.
insert into public.plant_reports (plant_id, user_id, kind) values
  ((select id from ids where name = 'hidden'), 'b0000000-0000-4000-8000-000000000002', 'wrong_species'),
  ((select id from ids where name = 'hidden'), 'b0000000-0000-4000-8000-000000000003', 'wrong_species'),
  ((select id from ids where name = 'hidden'), 'b0000000-0000-4000-8000-000000000004', 'wrong_species');

-- A user suggests a species.
set local role authenticated;
set local request.jwt.claims to '{"sub": "b0000000-0000-4000-8000-000000000002", "role": "authenticated"}';
insert into ids select 'suggestion', public.suggest_species('Planta sugerida', 'Plantus suggestus', array['Apelido teste'], array['cha', 'medicinal'], 'Descrição');
insert into ids select 'suggestion2', public.suggest_species('Outra sugerida');

-- Non-admins are refused ----------------------------------------------------------------
select throws_ok($$select * from public.admin_review_queue()$$, '42501', 'Apenas administradores.', 'regular user cannot read the review queue');
select throws_ok($$select * from public.admin_pending_species()$$, '42501', 'Apenas administradores.', 'regular user cannot list pending species');
select throws_ok(
  $$select public.review_species((select id from ids where name = 'suggestion'), 'approve')$$,
  '42501', 'Apenas administradores.', 'regular user cannot approve their own suggestion'
);

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
select throws_ok($$select * from public.admin_review_queue()$$, '42501', null, 'anon cannot call admin functions');

-- Review queue ------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "b0000000-0000-4000-8000-000000000009", "role": "authenticated"}';
select is((select count(*) from public.admin_review_queue()), 1::bigint, 'queue lists only plants under review');
select is(
  (select row(species_name, wrong_species_count)::text from public.admin_review_queue()),
  row('Arruda', 3)::text,
  'queue shows the species and how many people reported it'
);

select public.resolve_plant_review((select id from ids where name = 'hidden'), 'restore');
select is((select count(*) from public.admin_review_queue()), 0::bigint, 'restored plant leaves the queue');

-- Pending species -----------------------------------------------------------------------
select is((select count(*) from public.admin_pending_species()), 2::bigint, 'both suggestions are pending');
select is(
  (select row(other_names, tag_slugs, suggested_by_name)::text from public.admin_pending_species() where id = (select id from ids where name = 'suggestion')),
  row(array['Apelido teste'], array['cha', 'medicinal'], 'Dona Teste')::text,
  'pending list carries other names, tags and who suggested'
);

select throws_ok(
  $$select public.review_species((select id from ids where name = 'suggestion'), 'publish')$$,
  '22023', null, 'unknown action is rejected'
);

select public.review_species((select id from ids where name = 'suggestion'), 'approve');
select is((select status from public.species where id = (select id from ids where name = 'suggestion')), 'approved', 'approve publishes the species');
select is(
  (select reviewed_by from public.species where id = (select id from ids where name = 'suggestion')),
  'b0000000-0000-4000-8000-000000000009'::uuid,
  'approval records the admin'
);
select ok(
  exists (select 1 from public.search_species('plantus suggestus') where id = (select id from ids where name = 'suggestion')),
  'approved species shows up in search'
);
select throws_ok(
  $$select public.review_species((select id from ids where name = 'suggestion'), 'reject')$$,
  '22023', 'Sugestão não encontrada ou já revisada.', 'an approved species cannot be rejected'
);

select public.review_species((select id from ids where name = 'suggestion2'), 'reject');
select is((select count(*) from public.species where id = (select id from ids where name = 'suggestion2')), 0::bigint, 'reject deletes the suggestion');
select is((select count(*) from public.admin_pending_species()), 0::bigint, 'no suggestions left pending');

select * from finish();
rollback;
