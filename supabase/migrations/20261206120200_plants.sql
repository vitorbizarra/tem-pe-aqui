-- Registered plants and their photos.
--
-- Privacy: the `location` column (exact point) is readable only by the owner
-- and by admins. SELECT RLS on plants is restricted to them; public reads go
-- through the RPC functions (RPC migration), which only return
-- `public_location`.

create table public.plants (
  id uuid primary key default gen_random_uuid(),
  species_id uuid not null references public.species (id),
  created_by uuid not null references public.profiles (id) on delete cascade,
  location extensions.geography(point, 4326) not null,
  public_location extensions.geography(point, 4326) not null,
  precision text not null default 'exact' check (precision in ('exact', 'approximate')),
  is_private_property boolean not null default false,
  notes text check (char_length(notes) <= 500),
  status text not null default 'active'
    check (status in ('active', 'uncertain', 'under_review', 'removed')),
  last_confirmed_at timestamptz not null default now(),
  species_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.plants.location is 'Exact point. NEVER exposed to anyone other than the owner/admins.';
comment on column public.plants.public_location is 'Public point. Equal to location (exact) or shifted 100–250 m (approximate), drawn once by trigger.';
comment on column public.plants.status is 'active | uncertain (3+ not_found) | under_review (3+ wrong_species, hidden) | removed (soft delete)';
comment on column public.plants.species_reviewed_at is 'Last species review by an admin; earlier wrong_species reports no longer count.';

create index plants_public_location_gist_idx on public.plants using gist (public_location);
create index plants_species_id_idx on public.plants (species_id);
create index plants_created_by_created_at_idx on public.plants (created_by, created_at desc);
create index plants_status_idx on public.plants (status);

create trigger plants_set_updated_at
before update on public.plants
for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Public location
-- ---------------------------------------------------------------------------

-- Shifts a point between min_m and max_m meters in a random direction.
create function private.random_offset(
  point extensions.geography,
  min_m double precision,
  max_m double precision
)
returns extensions.geography
language sql
volatile
set search_path = ''
as $$
  select extensions.st_project(
    point,
    min_m + random() * (max_m - min_m),
    random() * 2 * pi()
  )::extensions.geography;
$$;

-- Draws public_location only on insert or when the owner changes location or
-- precision. On any other update the old value is kept, even if the client
-- tries to write public_location directly. Never recomputed on read: that
-- would let someone average many reads to recover the real point.
create function private.plants_set_public_location()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT'
     or new.location is distinct from old.location
     or new.precision is distinct from old.precision then
    if new.precision = 'exact' then
      new.public_location := new.location;
    else
      new.public_location := private.random_offset(new.location, 100, 250);
    end if;
  else
    new.public_location := old.public_location;
  end if;
  return new;
end;
$$;

create trigger plants_set_public_location
before insert or update on public.plants
for each row execute function private.plants_set_public_location();

-- Regular users may only change status to 'removed'. Changes made by
-- security definer functions (reports, admin review) run as the function
-- owner and are not subject to this rule.
create function private.plants_guard_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated'
     and new.status is distinct from old.status
     and not (select private.is_admin()) then
    if new.status <> 'removed' then
      raise exception 'Só é possível marcar o pé como removido.' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger plants_guard_status
before update of status on public.plants
for each row execute function private.plants_guard_status();

-- ---------------------------------------------------------------------------
-- Photos
-- ---------------------------------------------------------------------------

create table public.plant_photos (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references public.plants (id) on delete cascade,
  storage_path text not null unique
    check (storage_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'),
  created_by uuid not null references public.profiles (id) on delete cascade,
  -- clock_timestamp keeps the order of photos inserted in the same transaction.
  created_at timestamptz not null default clock_timestamp()
);

comment on column public.plant_photos.storage_path is 'Random name at the root of the plant-photos bucket (no user folder, so the public URL does not reveal the uploader).';

create index plant_photos_plant_id_idx on public.plant_photos (plant_id, created_at);

create function private.plant_photos_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Lock the plant so concurrent inserts cannot exceed the limit.
  perform 1 from public.plants where id = new.plant_id for update;
  if (select count(*) from public.plant_photos where plant_id = new.plant_id) >= 3 then
    raise exception 'Cada pé pode ter no máximo 3 fotos.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger plant_photos_limit
before insert on public.plant_photos
for each row execute function private.plant_photos_limit();

-- A photo is mandatory: the last photo of a plant cannot be deleted.
create function private.plant_photos_keep_one()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.plants where id = old.plant_id)
     and (select count(*) from public.plant_photos where plant_id = old.plant_id) <= 1 then
    raise exception 'O pé precisa ter pelo menos uma foto.' using errcode = '23514';
  end if;
  return old;
end;
$$;

-- pg_trigger_depth() = 0 skips the check when the plant itself is deleted (cascade).
create trigger plant_photos_keep_one
before delete on public.plant_photos
for each row
when (pg_trigger_depth() = 0)
execute function private.plant_photos_keep_one();

-- ---------------------------------------------------------------------------
-- Policy helpers
-- ---------------------------------------------------------------------------

create function private.plant_is_public(target_plant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.plants
    where id = target_plant_id and status in ('active', 'uncertain')
  );
$$;

create function private.plant_is_owned(target_plant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.plants
    where id = target_plant_id and created_by = (select auth.uid())
  );
$$;

revoke all on function private.plant_is_public(uuid), private.plant_is_owned(uuid) from public;
grant execute on function private.plant_is_public(uuid), private.plant_is_owned(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.plants enable row level security;
alter table public.plant_photos enable row level security;

revoke all on table public.plants, public.plant_photos from anon, authenticated;

-- plants: no direct INSERT (only through create_plant), no DELETE (soft delete).
grant select on table public.plants to authenticated;
grant update (location, precision, is_private_property, notes, status) on table public.plants to authenticated;

create policy "plants: only owner and admin can read (contains the exact location)"
on public.plants for select
to authenticated
using (created_by = (select auth.uid()) or (select private.is_admin()));

create policy "plants: owner and admin can update"
on public.plants for update
to authenticated
using (created_by = (select auth.uid()) or (select private.is_admin()))
with check (created_by = (select auth.uid()) or (select private.is_admin()));

grant select on table public.plant_photos to anon, authenticated;
grant insert (plant_id, storage_path) on table public.plant_photos to authenticated;
grant delete on table public.plant_photos to authenticated;

alter table public.plant_photos alter column created_by set default auth.uid();

create policy "plant_photos: public when the plant is public; owner and admin always"
on public.plant_photos for select
to anon, authenticated
using (
  private.plant_is_public(plant_id)
  or private.plant_is_owned(plant_id)
  or (select private.is_admin())
);

create policy "plant_photos: plant owner can add their own uploaded file"
on public.plant_photos for insert
to authenticated
with check (
  created_by = (select auth.uid())
  and private.plant_is_owned(plant_id)
  and exists (
    select 1 from storage.objects o
    where o.bucket_id = 'plant-photos'
      and o.name = storage_path
      and o.owner_id = (select auth.uid())::text
  )
);

create policy "plant_photos: owner and admin can delete"
on public.plant_photos for delete
to authenticated
using (created_by = (select auth.uid()) or (select private.is_admin()));
