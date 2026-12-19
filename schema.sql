-- Flotte Pilot : schéma initial Supabase
create extension if not exists pgcrypto;

create type public.fuel_status as enum ('pending','approved','rejected');
create type public.vehicle_location as enum ('on_site','garage','provider','travel','immobilized','other');

create table public.moderators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'moderator' check (role in ('admin','moderator')),
  created_at timestamptz not null default now()
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  registration text not null unique,
  make text,
  model text,
  mileage bigint,
  location public.vehicle_location not null default 'on_site',
  location_detail text,
  qr_token_hash text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.fuel_entries (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id),
  driver_name text not null,
  fuel_date timestamptz not null,
  liters numeric(10,2) not null check (liters > 0),
  total_price numeric(10,2) not null check (total_price >= 0),
  mileage bigint not null check (mileage >= 0),
  station text not null,
  receipt_path text,
  note text,
  status public.fuel_status not null default 'pending',
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.anomalies (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id),
  driver_name text not null,
  description text not null,
  photo_paths text[] not null default '{}',
  mileage bigint,
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  created_at timestamptz not null default now()
);

create table public.vehicle_deadlines (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  deadline_type text not null check (deadline_type in ('technical_inspection','periodic_visit','maintenance','other')),
  due_date date not null,
  appointment_date date,
  notes text,
  status text not null default 'to_schedule' check (status in ('to_schedule','appointment_booked','completed')),
  created_at timestamptz not null default now()
);

create table public.monthly_fuel_reports (
  id uuid primary key default gen_random_uuid(),
  month_start date not null,
  month_end date not null,
  generated_by uuid references auth.users(id),
  generated_at timestamptz not null default now(),
  check (month_end >= month_start)
);

create index fuel_vehicle_date_idx on public.fuel_entries(vehicle_id, fuel_date);
create index deadline_date_idx on public.vehicle_deadlines(due_date);
create index anomaly_vehicle_idx on public.anomalies(vehicle_id, created_at desc);

create or replace function public.is_moderator()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.moderators m where m.user_id = auth.uid()); $$;

alter table public.moderators enable row level security;
alter table public.vehicles enable row level security;
alter table public.fuel_entries enable row level security;
alter table public.anomalies enable row level security;
alter table public.vehicle_deadlines enable row level security;
alter table public.monthly_fuel_reports enable row level security;

-- Les chauffeurs passent exclusivement par la fonction Edge driver-submit.
create policy "moderators read own moderator row" on public.moderators for select to authenticated using (user_id = auth.uid());
create policy "moderators manage vehicles" on public.vehicles for all to authenticated using (public.is_moderator()) with check (public.is_moderator());
create policy "moderators manage fuels" on public.fuel_entries for all to authenticated using (public.is_moderator()) with check (public.is_moderator());
create policy "moderators manage anomalies" on public.anomalies for all to authenticated using (public.is_moderator()) with check (public.is_moderator());
create policy "moderators manage deadlines" on public.vehicle_deadlines for all to authenticated using (public.is_moderator()) with check (public.is_moderator());
create policy "moderators manage reports" on public.monthly_fuel_reports for all to authenticated using (public.is_moderator()) with check (public.is_moderator());

-- Storage : créer les buckets privés fuel-receipts et anomaly-photos dans le dashboard Supabase.
-- Ne jamais placer la clé service_role dans le frontend.
