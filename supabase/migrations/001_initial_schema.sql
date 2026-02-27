-- Profiles (extends auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text,
  avatar_url text,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', '')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trips
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  destination text not null default '',
  start_date date,
  end_date date,
  share_slug text unique not null default encode(gen_random_bytes(6), 'hex'),
  is_public boolean not null default true,
  cover_image_url text,
  created_at timestamptz not null default now()
);

alter table public.trips enable row level security;

create policy "Owner can do everything with own trips"
  on public.trips for all
  using (auth.uid() = owner_id);

create policy "Anyone can view public trips"
  on public.trips for select
  using (is_public = true);

-- Trip members (future use)
create table public.trip_members (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  role text not null default 'viewer' check (role in ('viewer', 'editor', 'admin')),
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique(trip_id, user_id)
);

alter table public.trip_members enable row level security;

-- Trip sections
create table public.trip_sections (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  type text not null check (type in ('schedule', 'checklist', 'cost')),
  enabled boolean not null default true,
  position integer not null default 0,
  unique(trip_id, type)
);

alter table public.trip_sections enable row level security;

create policy "Owner can manage trip sections"
  on public.trip_sections for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_sections.trip_id
      and trips.owner_id = auth.uid()
    )
  );

create policy "Anyone can view sections of public trips"
  on public.trip_sections for select
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_sections.trip_id
      and trips.is_public = true
    )
  );

-- Trip days
create table public.trip_days (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  date date,
  label text not null default '',
  position integer not null default 0
);

alter table public.trip_days enable row level security;

create policy "Owner can manage trip days"
  on public.trip_days for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_days.trip_id
      and trips.owner_id = auth.uid()
    )
  );

create policy "Anyone can view days of public trips"
  on public.trip_days for select
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_days.trip_id
      and trips.is_public = true
    )
  );

-- Activities
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  day_id uuid references public.trip_days(id) on delete cascade not null,
  time text not null default '',
  title text not null default '',
  location text not null default '',
  description text not null default '',
  maps_query text not null default '',
  position integer not null default 0
);

alter table public.activities enable row level security;

create policy "Owner can manage activities"
  on public.activities for all
  using (
    exists (
      select 1 from public.trip_days
      join public.trips on trips.id = trip_days.trip_id
      where trip_days.id = activities.day_id
      and trips.owner_id = auth.uid()
    )
  );

create policy "Anyone can view activities of public trips"
  on public.activities for select
  using (
    exists (
      select 1 from public.trip_days
      join public.trips on trips.id = trip_days.trip_id
      where trip_days.id = activities.day_id
      and trips.is_public = true
    )
  );

-- Checklist items
create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  label text not null default '',
  emoji text not null default '',
  position integer not null default 0
);

alter table public.checklist_items enable row level security;

create policy "Owner can manage checklist items"
  on public.checklist_items for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = checklist_items.trip_id
      and trips.owner_id = auth.uid()
    )
  );

create policy "Anyone can view checklist of public trips"
  on public.checklist_items for select
  using (
    exists (
      select 1 from public.trips
      where trips.id = checklist_items.trip_id
      and trips.is_public = true
    )
  );

-- Cost items
create table public.cost_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  label text not null default '',
  amount numeric not null default 0,
  currency text not null default 'BRL',
  per_person boolean not null default true,
  position integer not null default 0
);

alter table public.cost_items enable row level security;

create policy "Owner can manage cost items"
  on public.cost_items for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = cost_items.trip_id
      and trips.owner_id = auth.uid()
    )
  );

create policy "Anyone can view costs of public trips"
  on public.cost_items for select
  using (
    exists (
      select 1 from public.trips
      where trips.id = cost_items.trip_id
      and trips.is_public = true
    )
  );
