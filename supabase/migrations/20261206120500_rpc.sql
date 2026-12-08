-- RPC functions exposed by the API.
--
-- The public read functions are security definer and return ONLY public
-- fields: public_location (as lat/lng), never location or created_by.
-- Input parameters use prefixes (filter_, origin_) because input names
-- cannot repeat the names of the output columns.

-- ---------------------------------------------------------------------------
-- search_species
-- ---------------------------------------------------------------------------

create function public.search_species(query text)
returns table (
  id uuid,
  main_common_name text,
  scientific_name text,
  matched_name text,
  score real,
  tags text[]
)
language sql
stable
security definer
set search_path = ''
set pg_trgm.similarity_threshold = 0.3
set pg_trgm.word_similarity_threshold = 0.6
as $$
  with q as (
    select private.normalize_name(left(query, 80)) as term
  ),
  matches as (
    select
      n.species_id,
      n.name,
      -- Score: prefix/substring bonus + best similarity + half of the
      -- whole-name similarity (breaks ties in favor of the name closest
      -- to the term, e.g. "pere" → Peregum before Pereskia).
      greatest(
        extensions.similarity(n.normalized_name, q.term),
        extensions.word_similarity(q.term, n.normalized_name)
      )
      + 0.5 * extensions.similarity(n.normalized_name, q.term)
      + case
          when n.normalized_name like q.term || '%' then 1.0
          when n.normalized_name like '%' || q.term || '%' then 0.5
          else 0
        end as score
    from public.species_names n
    cross join q
    where char_length(q.term) >= 2
      and (
        n.normalized_name operator(extensions.%) q.term
        or q.term operator(extensions.<%) n.normalized_name
        or n.normalized_name like '%' || q.term || '%'
      )
  ),
  best as (
    select distinct on (m.species_id) m.species_id, m.name, m.score
    from matches m
    order by m.species_id, m.score desc, m.name
  )
  select
    s.id,
    s.main_common_name,
    s.scientific_name,
    b.name,
    b.score::real,
    coalesce(
      (select array_agg(st.tag_slug order by st.tag_slug) from public.species_tags st where st.species_id = s.id),
      '{}'
    )
  from best b
  join public.species s on s.id = b.species_id and s.status = 'approved'
  order by b.score desc, s.main_common_name
  limit 20;
$$;

-- ---------------------------------------------------------------------------
-- nearby_plants
-- ---------------------------------------------------------------------------

create function public.nearby_plants(
  filter_species_id uuid,
  origin_lat double precision,
  origin_lng double precision,
  radius_m integer default 5000,
  max_results integer default 20,
  filter_tag text default null
)
returns table (
  id uuid,
  species_id uuid,
  species_name text,
  lat double precision,
  lng double precision,
  "precision" text,
  is_private_property boolean,
  status text,
  last_confirmed_at timestamptz,
  distance_m double precision,
  photo_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  with origin as (
    select extensions.st_setsrid(
      extensions.st_makepoint(origin_lng, origin_lat), 4326
    )::extensions.geography as g
  )
  select
    p.id,
    p.species_id,
    s.main_common_name,
    extensions.st_y(p.public_location::extensions.geometry),
    extensions.st_x(p.public_location::extensions.geometry),
    p.precision,
    p.is_private_property,
    p.status,
    p.last_confirmed_at,
    extensions.st_distance(p.public_location, o.g),
    (select ph.storage_path from public.plant_photos ph where ph.plant_id = p.id order by ph.created_at, ph.id limit 1)
  from public.plants p
  join public.species s on s.id = p.species_id
  cross join origin o
  where origin_lat between -90 and 90
    and origin_lng between -180 and 180
    and p.status in ('active', 'uncertain')
    and (filter_species_id is null or p.species_id = filter_species_id)
    and (
      filter_tag is null
      or exists (select 1 from public.species_tags st where st.species_id = p.species_id and st.tag_slug = filter_tag)
    )
    and extensions.st_dwithin(p.public_location, o.g, least(greatest(coalesce(radius_m, 5000), 100), 50000))
  order by p.public_location operator(extensions.<->) o.g
  limit least(greatest(coalesce(max_results, 20), 1), 100);
$$;

-- ---------------------------------------------------------------------------
-- plants_in_bbox
-- ---------------------------------------------------------------------------

create function public.plants_in_bbox(
  min_lat double precision,
  min_lng double precision,
  max_lat double precision,
  max_lng double precision,
  filter_species_id uuid default null,
  filter_tag text default null
)
returns table (
  id uuid,
  species_id uuid,
  species_name text,
  lat double precision,
  lng double precision,
  "precision" text,
  is_private_property boolean,
  status text,
  last_confirmed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.species_id,
    s.main_common_name,
    extensions.st_y(p.public_location::extensions.geometry),
    extensions.st_x(p.public_location::extensions.geometry),
    p.precision,
    p.is_private_property,
    p.status,
    p.last_confirmed_at
  from public.plants p
  join public.species s on s.id = p.species_id
  where min_lat < max_lat
    and min_lng < max_lng
    and min_lat >= -90 and max_lat <= 90
    and min_lng >= -180 and max_lng <= 180
    and p.status in ('active', 'uncertain')
    and p.public_location operator(extensions.&&) extensions.st_makeenvelope(min_lng, min_lat, max_lng, max_lat, 4326)::extensions.geography
    and (filter_species_id is null or p.species_id = filter_species_id)
    and (
      filter_tag is null
      or exists (select 1 from public.species_tags st where st.species_id = p.species_id and st.tag_slug = filter_tag)
    )
  order by p.last_confirmed_at desc
  limit 500;
$$;

-- ---------------------------------------------------------------------------
-- get_plant: public details of a plant
-- ---------------------------------------------------------------------------

create function public.get_plant(plant_id uuid)
returns table (
  id uuid,
  species_id uuid,
  species_name text,
  scientific_name text,
  lat double precision,
  lng double precision,
  "precision" text,
  is_private_property boolean,
  notes text,
  status text,
  last_confirmed_at timestamptz,
  created_at timestamptz,
  photo_paths text[],
  not_found_count integer,
  wrong_species_count integer,
  is_owner boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.species_id,
    s.main_common_name,
    s.scientific_name,
    extensions.st_y(p.public_location::extensions.geometry),
    extensions.st_x(p.public_location::extensions.geometry),
    p.precision,
    p.is_private_property,
    p.notes,
    p.status,
    p.last_confirmed_at,
    p.created_at,
    coalesce(
      (select array_agg(ph.storage_path order by ph.created_at, ph.id) from public.plant_photos ph where ph.plant_id = p.id),
      '{}'
    ),
    (
      select count(distinct r.user_id)::integer from public.plant_reports r
      where r.plant_id = p.id and r.kind = 'not_found' and r.created_at > p.last_confirmed_at
    ),
    (
      select count(distinct r.user_id)::integer from public.plant_reports r
      where r.plant_id = p.id and r.kind = 'wrong_species'
        and r.created_at > coalesce(p.species_reviewed_at, p.created_at)
    ),
    coalesce(p.created_by = (select auth.uid()), false)
  from public.plants p
  join public.species s on s.id = p.species_id
  where p.id = get_plant.plant_id
    and (
      p.status in ('active', 'uncertain')
      or p.created_by = (select auth.uid())
      or (select private.is_admin())
    );
$$;

-- ---------------------------------------------------------------------------
-- create_plant: atomic registration (plant + photos)
-- ---------------------------------------------------------------------------

create function public.create_plant(
  species_id uuid,
  lat double precision,
  lng double precision,
  "precision" text,
  is_private_property boolean,
  notes text,
  photo_paths text[]
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  new_plant_id uuid;
  photo text;
  recent_count integer;
begin
  if uid is null then
    raise exception 'Faça login para cadastrar um pé.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.species s
    where s.id = create_plant.species_id and s.status = 'approved'
  ) then
    raise exception 'Espécie inválida ou ainda não aprovada.' using errcode = '22023';
  end if;

  if create_plant.lat is null or create_plant.lng is null
     or create_plant.lat not between -90 and 90
     or create_plant.lng not between -180 and 180 then
    raise exception 'Localização inválida.' using errcode = '22023';
  end if;

  if create_plant."precision" is null or create_plant."precision" not in ('exact', 'approximate') then
    raise exception 'Precisão inválida.' using errcode = '22023';
  end if;

  if create_plant.photo_paths is null
     or cardinality(create_plant.photo_paths) not between 1 and 3 then
    raise exception 'Envie de 1 a 3 fotos.' using errcode = '22023';
  end if;

  if (select count(distinct x) from unnest(create_plant.photo_paths) x) <> cardinality(create_plant.photo_paths) then
    raise exception 'Fotos repetidas.' using errcode = '22023';
  end if;

  -- Anti-spam: 5 registrations every 24 h (admins have no limit). The lock
  -- keeps concurrent calls from the same user from exceeding the limit.
  if not (select private.is_admin()) then
    perform pg_advisory_xact_lock(hashtextextended('create_plant:' || uid::text, 0));
    select count(*) into recent_count
    from public.plants p
    where p.created_by = uid and p.created_at > now() - interval '24 hours';
    if recent_count >= 5 then
      raise exception 'Você atingiu o limite de 5 cadastros a cada 24 horas.'
        using errcode = 'P0001', hint = 'rate_limited';
    end if;
  end if;

  foreach photo in array create_plant.photo_paths loop
    if not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'plant-photos'
        and o.name = photo
        and o.owner_id = uid::text
    ) then
      raise exception 'Foto não encontrada: %', photo using errcode = '22023';
    end if;
    if exists (select 1 from public.plant_photos ph where ph.storage_path = photo) then
      raise exception 'Foto já usada em outro pé: %', photo using errcode = '22023';
    end if;
  end loop;

  insert into public.plants (species_id, created_by, location, precision, is_private_property, notes)
  values (
    create_plant.species_id,
    uid,
    extensions.st_setsrid(extensions.st_makepoint(create_plant.lng, create_plant.lat), 4326)::extensions.geography,
    create_plant."precision",
    coalesce(create_plant.is_private_property, false),
    nullif(btrim(create_plant.notes), '')
  )
  returning id into new_plant_id;

  insert into public.plant_photos (plant_id, storage_path, created_by)
  select new_plant_id, x, uid
  from unnest(create_plant.photo_paths) with ordinality as t(x, ord)
  order by ord;

  return new_plant_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- my_plants: the current user's own plants, with the exact location
-- ---------------------------------------------------------------------------

create function public.my_plants()
returns table (
  id uuid,
  species_id uuid,
  species_name text,
  lat double precision,
  lng double precision,
  public_lat double precision,
  public_lng double precision,
  "precision" text,
  is_private_property boolean,
  notes text,
  status text,
  last_confirmed_at timestamptz,
  created_at timestamptz,
  photo_paths text[]
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    p.id,
    p.species_id,
    s.main_common_name,
    extensions.st_y(p.location::extensions.geometry),
    extensions.st_x(p.location::extensions.geometry),
    extensions.st_y(p.public_location::extensions.geometry),
    extensions.st_x(p.public_location::extensions.geometry),
    p.precision,
    p.is_private_property,
    p.notes,
    p.status,
    p.last_confirmed_at,
    p.created_at,
    coalesce(
      (select array_agg(ph.storage_path order by ph.created_at, ph.id) from public.plant_photos ph where ph.plant_id = p.id),
      '{}'
    )
  from public.plants p
  join public.species s on s.id = p.species_id
  where p.created_by = (select auth.uid())
    and p.status <> 'removed'
  order by p.created_at desc;
$$;

-- ---------------------------------------------------------------------------
-- suggest_species
-- ---------------------------------------------------------------------------

create function public.suggest_species(
  main_common_name text,
  scientific_name text default null,
  other_names text[] default '{}',
  tag_slugs text[] default '{}',
  description text default null
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  new_species_id uuid;
  clean_scientific text := nullif(btrim(suggest_species.scientific_name), '');
begin
  if uid is null then
    raise exception 'Faça login para sugerir uma espécie.' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('suggest_species:' || uid::text, 0));
  if (
    select count(*) from public.species s
    where s.suggested_by = uid and s.status = 'pending'
  ) >= 5 then
    raise exception 'Você já tem 5 sugestões aguardando aprovação.'
      using errcode = 'P0001', hint = 'rate_limited';
  end if;

  if clean_scientific is not null and exists (
    select 1 from public.species s where lower(s.scientific_name) = lower(clean_scientific)
  ) then
    raise exception 'Essa espécie já existe ou já foi sugerida.' using errcode = '23505';
  end if;

  if cardinality(coalesce(suggest_species.other_names, '{}')) > 10 then
    raise exception 'Envie no máximo 10 outros nomes.' using errcode = '22023';
  end if;

  insert into public.species (scientific_name, main_common_name, description, status, suggested_by)
  values (
    clean_scientific,
    btrim(suggest_species.main_common_name),
    nullif(btrim(suggest_species.description), ''),
    'pending',
    uid
  )
  returning id into new_species_id;

  insert into public.species_names (species_id, name, kind)
  select new_species_id, btrim(n), 'alias'
  from unnest(coalesce(suggest_species.other_names, '{}')) n
  where nullif(btrim(n), '') is not null
  on conflict (species_id, normalized_name) do nothing;

  insert into public.species_tags (species_id, tag_slug)
  select new_species_id, t.slug
  from public.tags t
  where t.slug = any (coalesce(suggest_species.tag_slugs, '{}'))
  on conflict do nothing;

  return new_species_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- resolve_plant_review: admin resolves a plant under review (3+ wrong_species)
-- ---------------------------------------------------------------------------

create function public.resolve_plant_review(
  plant_id uuid,
  action text,
  new_species_id uuid default null
)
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

  if action not in ('restore', 'change_species', 'remove') then
    raise exception 'Ação inválida: %', action using errcode = '22023';
  end if;

  if not exists (select 1 from public.plants p where p.id = resolve_plant_review.plant_id) then
    raise exception 'Pé não encontrado.' using errcode = 'P0002';
  end if;

  if action = 'change_species' then
    if not exists (
      select 1 from public.species s where s.id = new_species_id and s.status = 'approved'
    ) then
      raise exception 'Espécie inválida ou ainda não aprovada.' using errcode = '22023';
    end if;
    update public.plants p
    set species_id = new_species_id, status = 'active', species_reviewed_at = clock_timestamp()
    where p.id = resolve_plant_review.plant_id;
  elsif action = 'restore' then
    update public.plants p
    set status = 'active', species_reviewed_at = clock_timestamp()
    where p.id = resolve_plant_review.plant_id;
  else
    update public.plants p
    set status = 'removed', species_reviewed_at = clock_timestamp()
    where p.id = resolve_plant_review.plant_id;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Execute privileges
-- ---------------------------------------------------------------------------

revoke all on function
  public.search_species(text),
  public.nearby_plants(uuid, double precision, double precision, integer, integer, text),
  public.plants_in_bbox(double precision, double precision, double precision, double precision, uuid, text),
  public.get_plant(uuid),
  public.create_plant(uuid, double precision, double precision, text, boolean, text, text[]),
  public.my_plants(),
  public.suggest_species(text, text, text[], text[], text),
  public.resolve_plant_review(uuid, text, uuid)
from public, anon, authenticated;

grant execute on function
  public.search_species(text),
  public.nearby_plants(uuid, double precision, double precision, integer, integer, text),
  public.plants_in_bbox(double precision, double precision, double precision, double precision, uuid, text),
  public.get_plant(uuid)
to anon, authenticated;

grant execute on function
  public.create_plant(uuid, double precision, double precision, text, boolean, text, text[]),
  public.my_plants(),
  public.suggest_species(text, text, text[], text[], text),
  public.resolve_plant_review(uuid, text, uuid)
to authenticated;
