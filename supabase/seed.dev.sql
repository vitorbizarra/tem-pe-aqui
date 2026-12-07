-- LOCAL DEVELOPMENT ONLY. Never run in production.
--
-- Sample plants around central São Paulo so the map, search and "near me"
-- have something to show. Loaded after seed.sql by `supabase db reset`
-- (see db.seed.sql_paths in config.jsonc). Plants are inserted directly,
-- bypassing create_plant, so they have no photos.

insert into auth.users (id, email, raw_user_meta_data)
values (
  'd0000000-0000-4000-8000-000000000001',
  'dev-seed@example.invalid',
  '{"full_name": "Dados de Exemplo"}'
);

-- Deterministic pseudo-random layout.
select setseed(0.42);

insert into public.plants (species_id, created_by, location, precision, is_private_property, notes, status, last_confirmed_at, created_at)
select
  s.id,
  'd0000000-0000-4000-8000-000000000001',
  extensions.st_setsrid(
    extensions.st_makepoint(-46.6333 + (random() - 0.5) * 0.12, -23.5505 + (random() - 0.5) * 0.12),
    4326
  )::extensions.geography,
  case when random() < 0.3 then 'approximate' else 'exact' end,
  random() < 0.2,
  case when random() < 0.3 then 'Exemplo: perto da praça.' end,
  case when random() < 0.1 then 'uncertain' else 'active' end,
  now() - (random() * interval '120 days'),
  now() - interval '130 days'
from generate_series(1, 4) as copies
cross join public.species s
where s.status = 'approved';
