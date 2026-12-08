-- Name search (accents, case, typos, aliases) and species suggestion with
-- admin approval.
begin;
create extension if not exists pgtap with schema extensions;
select plan(32);

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'suggester@test.local'),
  ('a0000000-0000-4000-8000-000000000002', 'other@test.local'),
  ('a0000000-0000-4000-8000-000000000003', 'admin@test.local');
update public.profiles set role = 'admin' where id = 'a0000000-0000-4000-8000-000000000003';

-- Normalization ----------------------------------------------------------------------------
select is(private.normalize_name('  Capim-Santo '), 'capim santo', 'normalizes hyphen, spaces and case');
select is(private.normalize_name('Ora-pro-nóbis'), 'ora pro nobis', 'strips accents');
select is(private.normalize_name('pau-d''água'), 'pau d agua', 'strips apostrophe');
select is(private.normalize_name('50%_x'), '50 x', 'strips LIKE wildcards');

-- Search (anon) ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select is((select main_common_name from public.search_species('arruda') limit 1), 'Arruda', 'exact name');
select is((select main_common_name from public.search_species('ARRUDA') limit 1), 'Arruda', 'case-insensitive');
select is((select main_common_name from public.search_species('guine') limit 1), 'Guiné', 'accent-insensitive');
select is((select main_common_name from public.search_species('ora pro nobis') limit 1), 'Ora-pro-nóbis', 'space instead of hyphen');
select is((select main_common_name from public.search_species('aruda') limit 1), 'Arruda', 'tolerates a missing letter');
select is((select main_common_name from public.search_species('jabuticba') limit 1), 'Jabuticaba', 'tolerates a typo');
select is((select main_common_name from public.search_species('boldu') limit 1), 'Boldo', 'tolerates a swapped vowel');
select is((select main_common_name from public.search_species('capim limao') limit 1), 'Capim-santo', 'finds by alias');
select is((select main_common_name from public.search_species('Ruta graveolens') limit 1), 'Arruda', 'finds by scientific name');
select is((select main_common_name from public.search_species('Rosmarinus') limit 1), 'Alecrim', 'finds by scientific synonym');
select is((select main_common_name from public.search_species('espada de ogum') limit 1), 'Espada-de-são-jorge', 'multi-word alias');
select is((select main_common_name from public.search_species('pere') limit 1), 'Peregum', 'closest prefix match ranks first');
select is((select matched_name from public.search_species('capim limao') limit 1), 'capim-limão', 'reports which name matched');
select ok((select 'religioso' = any (tags) from public.search_species('arruda') limit 1), 'returns tags');
select ok(
  (select count(*) = 2 from public.search_species('erva cidreira')
   where main_common_name in ('Melissa', 'Erva-cidreira-de-arbusto')),
  'ambiguous common name returns both species'
);
select is((select count(*) from public.search_species('')), 0::bigint, 'empty search returns nothing');
select is((select count(*) from public.search_species('a')), 0::bigint, 'one-letter search returns nothing');
select is((select count(*) from public.search_species('xyzwqk')), 0::bigint, 'unrelated term returns nothing');
select ok((select count(*) <= 20 from public.search_species('ar')), 'at most 20 results');

-- Species suggestion ----------------------------------------------------------------------
select throws_ok(
  $$select public.suggest_species('Teste')$$, '42501', null, 'anon cannot suggest a species'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

create temp table sug as
select public.suggest_species('Vence-demanda', null, array['vence-tudo', ' '], array['religioso', 'inexistente']) as id;

select is((select status from public.species where id = (select id from sug)), 'pending', 'suggestion starts as pending');
select is((select count(*) from public.search_species('vence demanda')), 0::bigint, 'pending species is not searchable');
select is(
  (select array_agg(tag_slug) from public.species_tags where species_id = (select id from sug)),
  array['religioso'],
  'only existing tags are stored'
);
select throws_ok(
  $$select public.suggest_species('Outra arruda', 'ruta GRAVEOLENS')$$,
  '23505', null, 'rejects an existing scientific name'
);

set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is((select count(*) from public.species where id = (select id from sug)), 0::bigint, 'another user cannot see the pending suggestion');

update public.species set status = 'approved' where id = (select id from sug);
reset role;
select is((select status from public.species where id = (select id from sug)), 'pending', 'regular user cannot approve a species');

-- Admin approves --------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-000000000003", "role": "authenticated"}';
update public.species set status = 'approved', scientific_name = 'Justicia gendarussa' where id = (select id from sug);
reset role;

select is(
  (select reviewed_by from public.species where id = (select id from sug)),
  'a0000000-0000-4000-8000-000000000003'::uuid,
  'approval records the reviewer'
);
select is(
  (select main_common_name from public.search_species('vence tudo') limit 1),
  'Vence-demanda',
  'approved species is searchable, including by alias'
);

select * from finish();
rollback;
