-- Admins can edit a pending species suggestion before approving it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);
-- Start without suggestions left in a development database (rolled back at the end).
delete from public.species where status = 'pending';

insert into auth.users (id, email) values
  ('c0000000-0000-4000-8000-000000000001', 'suggester@test.local'),
  ('c0000000-0000-4000-8000-000000000009', 'admin@test.local');
update public.profiles set role = 'admin' where id = 'c0000000-0000-4000-8000-000000000009';

create temp table ids (name text primary key, id uuid);
grant all on ids to public;

set local role authenticated;
set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
insert into ids select 'suggestion', public.suggest_species('Plantaa teste', 'Testus erradus', array['Apelido um', 'Planta teste'], array['cha'], 'Descriçao com erro');

-- Only admins -----------------------------------------------------------------------
select throws_ok(
  $$select public.update_species_suggestion((select id from ids where name = 'suggestion'), 'Planta teste')$$,
  '42501', 'Apenas administradores.', 'the person who suggested cannot edit it through this function'
);
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
select throws_ok(
  $$select public.update_species_suggestion(gen_random_uuid(), 'Planta teste')$$,
  '42501', null, 'anon cannot call it'
);

-- Admin fixes the suggestion ------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-000000000009", "role": "authenticated"}';

-- The new main name ("Planta teste") was one of the other names.
select lives_ok(
  $$select public.update_species_suggestion(
      (select id from ids where name = 'suggestion'),
      ' Planta teste ', 'Testus editus', array['Apelido um', 'Apelido dois', ' '], array['panc', 'tempero', 'naoexiste'],
      'Descrição corrigida.'
    )$$,
  'admin can edit a pending suggestion'
);

reset role;
select is(
  (select row(main_common_name, scientific_name, description, status)::text from public.species where id = (select id from ids where name = 'suggestion')),
  row('Planta teste', 'Testus editus', 'Descrição corrigida.', 'pending')::text,
  'names and description are trimmed and saved; it stays pending'
);
select set_eq(
  $$select name || ':' || kind from public.species_names where species_id = (select id from ids where name = 'suggestion')$$,
  array['Planta teste:common', 'Testus editus:scientific', 'Apelido um:alias', 'Apelido dois:alias'],
  'search names follow the edit (the old misspelled names are gone, blank names are skipped)'
);
select set_eq(
  $$select tag_slug from public.species_tags where species_id = (select id from ids where name = 'suggestion')$$,
  array['panc', 'tempero'],
  'uses are replaced; unknown tags are ignored'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-000000000009", "role": "authenticated"}';
select public.update_species_suggestion((select id from ids where name = 'suggestion'), 'Planta teste', null, '{}', '{}', '');
reset role;
select is(
  (select row(scientific_name, description)::text from public.species where id = (select id from ids where name = 'suggestion')),
  row(null::text, null::text)::text,
  'scientific name and description can be cleared'
);
select is(
  (select count(*) from public.species_names where species_id = (select id from ids where name = 'suggestion') and kind <> 'common'),
  0::bigint,
  'clearing removes the scientific name and aliases from search'
);
select is(
  (select count(*) from public.species_tags where species_id = (select id from ids where name = 'suggestion')),
  0::bigint,
  'uses can be cleared'
);

-- Refusals ------------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-000000000009", "role": "authenticated"}';
select throws_ok(
  $$select public.update_species_suggestion((select id from ids where name = 'suggestion'), 'Planta teste', 'Ruta graveolens')$$,
  '23505', 'Essa espécie já existe ou já foi sugerida.', 'cannot take the scientific name of another species'
);
select throws_ok(
  $$select public.update_species_suggestion(
      (select id from ids where name = 'suggestion'), 'Planta teste', null,
      array['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10', 'a11'])$$,
  '22023', 'Envie no máximo 10 outros nomes.', 'at most 10 other names'
);
select throws_ok(
  $$select public.update_species_suggestion((select id from public.species where main_common_name = 'Arruda'), 'Arruda nova')$$,
  '22023', 'Sugestão não encontrada ou já revisada.', 'approved species cannot be edited through it'
);
select throws_ok(
  $$select public.update_species_suggestion(gen_random_uuid(), 'Nada')$$,
  '22023', 'Sugestão não encontrada ou já revisada.', 'unknown id'
);

select * from finish();
rollback;
