-- Admins can fix a species suggestion (typos, wrong scientific name, missing
-- uses) before approving it, instead of rejecting it and asking again.

create function public.update_species_suggestion(
  species_id uuid,
  main_common_name text,
  scientific_name text default null,
  other_names text[] default '{}',
  tag_slugs text[] default '{}',
  description text default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
-- The parameter is called species_id (part of the API); in ON CONFLICT and
-- column lists that name means the column.
#variable_conflict use_column
declare
  target uuid := update_species_suggestion.species_id;
  clean_scientific text := nullif(btrim(update_species_suggestion.scientific_name), '');
begin
  if not (select private.is_admin()) then
    raise exception 'Apenas administradores.' using errcode = '42501';
  end if;

  -- Only suggestions: approved species are edited elsewhere (not by this function).
  perform 1 from public.species s where s.id = target and s.status = 'pending' for update;
  if not found then
    raise exception 'Sugestão não encontrada ou já revisada.' using errcode = '22023';
  end if;

  if clean_scientific is not null and exists (
    select 1 from public.species s
    where lower(s.scientific_name) = lower(clean_scientific) and s.id <> target
  ) then
    raise exception 'Essa espécie já existe ou já foi sugerida.' using errcode = '23505';
  end if;

  if cardinality(coalesce(update_species_suggestion.other_names, '{}')) > 10 then
    raise exception 'Envie no máximo 10 outros nomes.' using errcode = '22023';
  end if;

  -- Aliases go first: if the new main name was one of them, the name sync
  -- trigger must find the slot free, or the main name would vanish from search.
  delete from public.species_names n where n.species_id = target and n.kind = 'alias';

  update public.species s
  set main_common_name = btrim(update_species_suggestion.main_common_name),
      scientific_name = clean_scientific,
      description = nullif(btrim(update_species_suggestion.description), '')
  where s.id = target;

  insert into public.species_names (species_id, name, kind)
  select target, btrim(n), 'alias'
  from unnest(coalesce(update_species_suggestion.other_names, '{}')) n
  where nullif(btrim(n), '') is not null
  on conflict (species_id, normalized_name) do nothing;

  delete from public.species_tags t where t.species_id = target;
  insert into public.species_tags (species_id, tag_slug)
  select target, t.slug
  from public.tags t
  where t.slug = any (coalesce(update_species_suggestion.tag_slugs, '{}'))
  on conflict do nothing;
end;
$$;

revoke all on function public.update_species_suggestion(uuid, text, text, text[], text[], text)
from public, anon, authenticated;
grant execute on function public.update_species_suggestion(uuid, text, text, text[], text[], text)
to authenticated;
