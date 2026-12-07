-- Reports: 24h limit, uncertain status, under review after wrong_species,
-- admin resolution and owner status rules.
begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

-- Start from an empty plants table (rolled back at the end) so local sample
-- data from seed.dev.sql cannot affect counts or ordering.
delete from public.plants;

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'owner@test.local'),
  ('a0000000-0000-4000-8000-000000000002', 'u2@test.local'),
  ('a0000000-0000-4000-8000-000000000003', 'u3@test.local'),
  ('a0000000-0000-4000-8000-000000000004', 'u4@test.local'),
  ('a0000000-0000-4000-8000-000000000005', 'u5@test.local'),
  ('a0000000-0000-4000-8000-000000000009', 'admin@test.local');
update public.profiles set role = 'admin' where id = 'a0000000-0000-4000-8000-000000000009';

create temp table ids (name text primary key, id uuid);
grant all on ids to public;

with inserted as (
  insert into public.plants (species_id, created_by, location, precision)
  values (
    (select id from public.species where main_common_name = 'Arruda'),
    'a0000000-0000-4000-8000-000000000001',
    'SRID=4326;POINT(-46.63 -23.55)',
    'exact'
  )
  returning id
)
insert into ids select 'p', id from inserted;

insert into public.species (main_common_name, status) values ('Pendente de teste', 'pending');
insert into ids select 'pending_species', id from public.species where main_common_name = 'Pendente de teste';

-- Anon cannot report ---------------------------------------------------------------------
set local role anon;
select throws_ok(
  $$insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'confirmed')$$,
  '42501', null, 'anon cannot report'
);

-- Confirmation and 24h limit -------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';
insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'confirmed');
reset role;
select ok(
  (select last_confirmed_at > created_at from public.plants where id = (select id from ids where name = 'p')),
  'confirmation updates last_confirmed_at'
);

set local role authenticated;
select throws_ok(
  $$insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'confirmed')$$,
  'P0001', 'Você já enviou este tipo de aviso para este pé nas últimas 24 horas.',
  'same report kind twice within 24 h is rejected'
);
select lives_ok(
  $$insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'not_found')$$,
  'a different kind within 24 h is allowed'
);
select throws_ok(
  $$insert into public.plant_reports (plant_id, kind, user_id) values ((select id from ids where name = 'p'), 'wrong_species', 'a0000000-0000-4000-8000-000000000003')$$,
  '42501', null, 'cannot report on behalf of another user'
);

reset role;
update public.plant_reports set created_at = now() - interval '25 hours'
where user_id = 'a0000000-0000-4000-8000-000000000002' and kind = 'confirmed';
set local role authenticated;
select lives_ok(
  $$insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'confirmed')$$,
  'same kind is allowed again after 24 h'
);
select is((select count(*) from public.plant_reports), 3::bigint, 'user sees only their own reports');

-- Uncertain after 3 distinct "not found" ------------------------------------------------
-- u2's not_found came before u2's latest confirmation, so it no longer counts.
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000003", "role": "authenticated"}';
insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'not_found');
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000004", "role": "authenticated"}';
insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'not_found');
select is((select status from public.get_plant((select id from ids where name = 'p'))), 'active', 'not_found reports before the last confirmation do not count');
select is((select not_found_count from public.get_plant((select id from ids where name = 'p'))), 2, 'not_found_count counts reports since the last confirmation');

set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000005", "role": "authenticated"}';
insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'not_found');
select is((select status from public.get_plant((select id from ids where name = 'p'))), 'uncertain', '3 distinct not_found reports make the plant uncertain');

set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'confirmed');
select is((select status from public.get_plant((select id from ids where name = 'p'))), 'active', 'a confirmation brings the plant back to active');
select is((select not_found_count from public.get_plant((select id from ids where name = 'p'))), 0, 'a confirmation resets not_found_count');

-- The same user repeating "not found" counts once.
reset role;
update public.plants set last_confirmed_at = now() - interval '48 hours' where id = (select id from ids where name = 'p');
delete from public.plant_reports where kind = 'not_found';
insert into public.plant_reports (plant_id, user_id, kind) values
  ((select id from ids where name = 'p'), 'a0000000-0000-4000-8000-000000000002', 'not_found');
update public.plant_reports set created_at = now() - interval '30 hours' where kind = 'not_found';
set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';
insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'not_found');
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000003", "role": "authenticated"}';
insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'not_found');
select is((select status from public.get_plant((select id from ids where name = 'p'))), 'active', 'repeated not_found from the same user counts once');

-- Under review after 3 distinct "wrong species" -----------------------------------------
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';
insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'wrong_species');
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000003", "role": "authenticated"}';
insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'wrong_species');
select is((select wrong_species_count from public.get_plant((select id from ids where name = 'p'))), 2, 'wrong_species_count is exposed');
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000004", "role": "authenticated"}';
insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'wrong_species');

select is((select count(*) from public.get_plant((select id from ids where name = 'p'))), 0::bigint, '3 distinct wrong_species hide the plant from other users');
select is((select count(*) from public.nearby_plants(null, -23.55, -46.63)), 0::bigint, 'plant under review is gone from nearby_plants');
select throws_ok(
  $$insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'confirmed')$$,
  '42501', null, 'a plant under review cannot be reported'
);
select throws_ok(
  $$select public.resolve_plant_review((select id from ids where name = 'p'), 'restore')$$,
  '42501', 'Apenas administradores.', 'regular user cannot resolve a review'
);

-- Admin queue and resolution --------------------------------------------------------------
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000009", "role": "authenticated"}';
select is((select count(*) from public.plants where status = 'under_review'), 1::bigint, 'admin sees the plant in the review queue');

select public.resolve_plant_review((select id from ids where name = 'p'), 'restore');
select is((select status from public.get_plant((select id from ids where name = 'p'))), 'active', 'restore brings the plant back to active');
select is((select wrong_species_count from public.get_plant((select id from ids where name = 'p'))), 0, 'review resets wrong_species_count');

set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000005", "role": "authenticated"}';
insert into public.plant_reports (plant_id, kind) values ((select id from ids where name = 'p'), 'wrong_species');
select is((select status from public.get_plant((select id from ids where name = 'p'))), 'active', 'reports before the review no longer count');

set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000009", "role": "authenticated"}';
select throws_ok(
  $$select public.resolve_plant_review((select id from ids where name = 'p'), 'change_species', (select id from ids where name = 'pending_species'))$$,
  '22023', 'Espécie inválida ou ainda não aprovada.', 'cannot move a plant to a pending species'
);
select throws_ok(
  $$select public.resolve_plant_review((select id from ids where name = 'p'), 'explode')$$,
  '22023', null, 'unknown action is rejected'
);
select public.resolve_plant_review((select id from ids where name = 'p'), 'change_species', (select id from public.species where main_common_name = 'Boldo'));
select is((select species_name from public.get_plant((select id from ids where name = 'p'))), 'Boldo', 'change_species fixes the species');

-- Owner status rules ----------------------------------------------------------------------
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select throws_ok(
  $$update public.plants set status = 'uncertain' where id = (select id from ids where name = 'p')$$,
  '42501', 'Só é possível marcar o pé como removido.', 'owner cannot set arbitrary status'
);
select lives_ok(
  $$update public.plants set status = 'removed' where id = (select id from ids where name = 'p')$$,
  'owner can remove (soft delete) their plant'
);
select throws_ok(
  $$update public.plants set status = 'active' where id = (select id from ids where name = 'p')$$,
  '42501', null, 'owner cannot restore a removed plant'
);

set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000009", "role": "authenticated"}';
select public.resolve_plant_review((select id from ids where name = 'p'), 'remove');
select is((select status from public.get_plant((select id from ids where name = 'p'))), 'removed', 'admin can remove a plant');

select * from finish();
rollback;
