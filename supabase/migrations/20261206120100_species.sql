-- Species, names (every search goes through species_names) and usage tags.

create table public.species (
  id uuid primary key default gen_random_uuid(),
  scientific_name text check (char_length(scientific_name) between 3 and 120),
  main_common_name text not null check (char_length(main_common_name) between 2 and 80),
  description text check (char_length(description) <= 1000),
  status text not null default 'pending' check (status in ('approved', 'pending')),
  suggested_by uuid references public.profiles (id) on delete set null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.species is 'Species. User suggestions start as pending and only show up in search after an admin approves them.';

create unique index species_scientific_name_key
  on public.species (lower(scientific_name))
  where scientific_name is not null;
create index species_status_idx on public.species (status);

create table public.species_names (
  id uuid primary key default gen_random_uuid(),
  species_id uuid not null references public.species (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  normalized_name text not null,
  kind text not null check (kind in ('common', 'alias', 'yoruba', 'scientific')),
  unique (species_id, normalized_name)
);

comment on column public.species_names.normalized_name is 'lower(unaccent(name)) with letters/digits only; filled by trigger. Indexed with pg_trgm.';

create index species_names_normalized_trgm_idx
  on public.species_names using gin (normalized_name extensions.gin_trgm_ops);
create index species_names_species_id_idx on public.species_names (species_id);

create table public.tags (
  slug text primary key check (slug ~ '^[a-z]+$'),
  label text not null
);

comment on column public.tags.label is 'Label shown in the UI (Portuguese).';

create table public.species_tags (
  species_id uuid not null references public.species (id) on delete cascade,
  tag_slug text not null references public.tags (slug) on delete cascade,
  primary key (species_id, tag_slug)
);

create index species_tags_tag_slug_idx on public.species_tags (tag_slug);

insert into public.tags (slug, label) values
  ('cha', 'Chá'),
  ('tempero', 'Tempero'),
  ('panc', 'PANC'),
  ('fruta', 'Fruta'),
  ('medicinal', 'Medicinal'),
  ('religioso', 'Uso religioso'),
  ('ornamental', 'Ornamental');

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create function private.species_names_normalize()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name := btrim(new.name);
  new.normalized_name := private.normalize_name(new.name);
  if char_length(new.normalized_name) < 2 then
    raise exception 'Nome inválido: %', new.name using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger species_names_normalize
before insert or update of name on public.species_names
for each row execute function private.species_names_normalize();

-- Keeps the main common name and the scientific name inside species_names.
create function private.species_sync_names()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.main_common_name is distinct from old.main_common_name then
      delete from public.species_names
      where species_id = new.id
        and kind = 'common'
        and normalized_name = private.normalize_name(old.main_common_name);
    end if;
    if new.scientific_name is distinct from old.scientific_name and old.scientific_name is not null then
      delete from public.species_names
      where species_id = new.id
        and kind = 'scientific'
        and normalized_name = private.normalize_name(old.scientific_name);
    end if;
  end if;

  insert into public.species_names (species_id, name, kind)
  values (new.id, new.main_common_name, 'common')
  on conflict (species_id, normalized_name) do nothing;

  if new.scientific_name is not null then
    insert into public.species_names (species_id, name, kind)
    values (new.id, new.scientific_name, 'scientific')
    on conflict (species_id, normalized_name) do nothing;
  end if;

  return null;
end;
$$;

create trigger species_sync_names
after insert or update of main_common_name, scientific_name on public.species
for each row execute function private.species_sync_names();

-- Records who approved a species and when.
create function private.species_set_reviewed()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    new.reviewed_by := (select auth.uid());
    new.reviewed_at := now();
  end if;
  return new;
end;
$$;

create trigger species_set_reviewed
before update of status on public.species
for each row execute function private.species_set_reviewed();

-- Whether a species is visible to the current user. Used by the policies of
-- child tables so they do not depend on a subquery running under RLS.
create function private.species_is_visible(target_species_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.species s
    where s.id = target_species_id
      and (
        s.status = 'approved'
        or s.suggested_by = (select auth.uid())
        or (select private.is_admin())
      )
  );
$$;

revoke all on function private.species_is_visible(uuid) from public;
grant execute on function private.species_is_visible(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.species enable row level security;
alter table public.species_names enable row level security;
alter table public.tags enable row level security;
alter table public.species_tags enable row level security;

revoke all on table public.species, public.species_names, public.tags, public.species_tags
  from anon, authenticated;

grant select on table public.species, public.species_names, public.tags, public.species_tags
  to anon, authenticated;

-- Direct writes are admin-only (user suggestions go through suggest_species).
grant update (scientific_name, main_common_name, description, status) on table public.species to authenticated;
grant delete on table public.species to authenticated;
grant insert, update (name, kind), delete on table public.species_names to authenticated;
grant insert, delete on table public.species_tags to authenticated;

create policy "species: approved for everyone; pending for suggester and admin"
on public.species for select
to anon, authenticated
using (
  status = 'approved'
  or suggested_by = (select auth.uid())
  or (select private.is_admin())
);

create policy "species: admin can update"
on public.species for update
to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy "species: admin can delete"
on public.species for delete
to authenticated
using ((select private.is_admin()));

create policy "species_names: visible when the species is visible"
on public.species_names for select
to anon, authenticated
using (private.species_is_visible(species_id));

create policy "species_names: admin can insert"
on public.species_names for insert
to authenticated
with check ((select private.is_admin()));

create policy "species_names: admin can update"
on public.species_names for update
to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy "species_names: admin can delete"
on public.species_names for delete
to authenticated
using ((select private.is_admin()));

create policy "tags: everyone can read"
on public.tags for select
to anon, authenticated
using (true);

create policy "species_tags: visible when the species is visible"
on public.species_tags for select
to anon, authenticated
using (private.species_is_visible(species_id));

create policy "species_tags: admin can insert"
on public.species_tags for insert
to authenticated
with check ((select private.is_admin()));

create policy "species_tags: admin can delete"
on public.species_tags for delete
to authenticated
using ((select private.is_admin()));
