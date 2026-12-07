-- Confirmations and reports ("still here", "not found", "wrong species").

create table public.plant_reports (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references public.plants (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('confirmed', 'not_found', 'wrong_species')),
  created_at timestamptz not null default now()
);

create index plant_reports_plant_kind_created_idx on public.plant_reports (plant_id, kind, created_at desc);
create index plant_reports_user_idx on public.plant_reports (user_id, plant_id, kind, created_at desc);

-- How many distinct users must report before the status changes.
create function private.report_threshold()
returns integer
language sql
immutable
set search_path = ''
as $$ select 3 $$;

-- One report of each kind, per user, per plant, every 24 h (rolling window).
create function private.plant_reports_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.plant_reports
    where plant_id = new.plant_id
      and user_id = new.user_id
      and kind = new.kind
      and created_at > now() - interval '24 hours'
  ) then
    raise exception 'Você já enviou este tipo de aviso para este pé nas últimas 24 horas.'
      using errcode = 'P0001', hint = 'rate_limited';
  end if;
  -- clock_timestamp orders reports made within the same transaction.
  new.created_at := clock_timestamp();
  return new;
end;
$$;

create trigger plant_reports_rate_limit
before insert on public.plant_reports
for each row execute function private.plant_reports_rate_limit();

-- Updates the plant's status and last_confirmed_at from the report.
create function private.plant_reports_apply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  plant record;
  distinct_users integer;
begin
  select * into plant from public.plants where id = new.plant_id for update;

  if new.kind = 'confirmed' then
    update public.plants
    set last_confirmed_at = new.created_at,
        status = case when status = 'uncertain' then 'active' else status end
    where id = new.plant_id;

  elsif new.kind = 'not_found' then
    select count(distinct user_id) into distinct_users
    from public.plant_reports
    where plant_id = new.plant_id
      and kind = 'not_found'
      and created_at > plant.last_confirmed_at;

    if distinct_users >= private.report_threshold() and plant.status = 'active' then
      update public.plants set status = 'uncertain' where id = new.plant_id;
    end if;

  elsif new.kind = 'wrong_species' then
    select count(distinct user_id) into distinct_users
    from public.plant_reports
    where plant_id = new.plant_id
      and kind = 'wrong_species'
      and created_at > coalesce(plant.species_reviewed_at, plant.created_at);

    if distinct_users >= private.report_threshold() and plant.status in ('active', 'uncertain') then
      update public.plants set status = 'under_review' where id = new.plant_id;
    end if;
  end if;

  return null;
end;
$$;

create trigger plant_reports_apply
after insert on public.plant_reports
for each row execute function private.plant_reports_apply();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.plant_reports enable row level security;

revoke all on table public.plant_reports from anon, authenticated;
grant select on table public.plant_reports to authenticated;
grant insert (plant_id, kind) on table public.plant_reports to authenticated;

create policy "plant_reports: self and admin can read"
on public.plant_reports for select
to authenticated
using (user_id = (select auth.uid()) or (select private.is_admin()));

-- Only public plants (active or uncertain) can be reported.
create policy "plant_reports: signed-in user can report a public plant"
on public.plant_reports for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and private.plant_is_public(plant_id)
);
