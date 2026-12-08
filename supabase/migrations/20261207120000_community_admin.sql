-- Admin tools for the community phase: the queue of hidden plants and the
-- review of species suggestions.

-- ---------------------------------------------------------------------------
-- admin_review_queue: plants hidden after 3+ "wrong species" reports
-- ---------------------------------------------------------------------------

create function public.admin_review_queue()
returns table (
  id uuid,
  species_id uuid,
  species_name text,
  scientific_name text,
  created_at timestamptz,
  photo_paths text[],
  wrong_species_count integer,
  last_reported_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Apenas administradores.' using errcode = '42501';
  end if;

  return query
  select
    p.id,
    p.species_id,
    s.main_common_name,
    s.scientific_name,
    p.created_at,
    coalesce(
      (select array_agg(ph.storage_path order by ph.created_at, ph.id) from public.plant_photos ph where ph.plant_id = p.id),
      '{}'
    ),
    r.reporters,
    r.last_at
  from public.plants p
  join public.species s on s.id = p.species_id
  cross join lateral (
    select count(distinct pr.user_id)::integer as reporters, max(pr.created_at) as last_at
    from public.plant_reports pr
    where pr.plant_id = p.id
      and pr.kind = 'wrong_species'
      and pr.created_at > coalesce(p.species_reviewed_at, p.created_at)
  ) r
  where p.status = 'under_review'
  -- Oldest first: whoever waited longest is reviewed first.
  order by r.last_at nulls first, p.created_at;
end;
$$;

-- ---------------------------------------------------------------------------
-- admin_pending_species: suggestions waiting for approval
-- ---------------------------------------------------------------------------

create function public.admin_pending_species()
returns table (
  id uuid,
  main_common_name text,
  scientific_name text,
  description text,
  other_names text[],
  tag_slugs text[],
  suggested_by_name text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Apenas administradores.' using errcode = '42501';
  end if;

  return query
  select
    s.id,
    s.main_common_name,
    s.scientific_name,
    s.description,
    coalesce(
      (select array_agg(n.name order by n.name) from public.species_names n
       where n.species_id = s.id and n.kind not in ('common', 'scientific')),
      '{}'
    ),
    coalesce(
      (select array_agg(t.tag_slug order by t.tag_slug) from public.species_tags t where t.species_id = s.id),
      '{}'
    ),
    pr.display_name,
    s.created_at
  from public.species s
  left join public.profiles pr on pr.id = s.suggested_by
  where s.status = 'pending'
  order by s.created_at;
end;
$$;

-- ---------------------------------------------------------------------------
-- review_species: approve or reject a pending suggestion
-- ---------------------------------------------------------------------------

-- Rejecting deletes the suggestion (with its names and tags). A pending
-- species never has plants: create_plant only accepts approved species.
create function public.review_species(species_id uuid, action text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Apenas administradores.' using errcode = '42501';
  end if;

  if action not in ('approve', 'reject') then
    raise exception 'Ação inválida: %', action using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.species s
    where s.id = review_species.species_id and s.status = 'pending'
  ) then
    raise exception 'Sugestão não encontrada ou já revisada.' using errcode = '22023';
  end if;

  if action = 'approve' then
    update public.species s set status = 'approved' where s.id = review_species.species_id;
  else
    delete from public.species s where s.id = review_species.species_id;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Execute privileges
-- ---------------------------------------------------------------------------

revoke all on function
  public.admin_review_queue(),
  public.admin_pending_species(),
  public.review_species(uuid, text)
from public, anon, authenticated;

grant execute on function
  public.admin_review_queue(),
  public.admin_pending_species(),
  public.review_species(uuid, text)
to authenticated;
