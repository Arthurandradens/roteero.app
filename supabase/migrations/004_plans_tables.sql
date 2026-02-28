-- Plans table
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  display_name text not null,
  description text,
  stripe_product_id text unique,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.plans enable row level security;

create policy "Anyone can read active plans"
  on public.plans for select
  using (is_active = true);

-- Plan prices table
create table public.plan_prices (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid references public.plans(id) on delete cascade not null,
  stripe_price_id text unique,
  interval text not null check (interval in ('month', 'year')),
  amount integer not null,
  currency text not null default 'brl',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.plan_prices enable row level security;

create policy "Anyone can read active plan prices"
  on public.plan_prices for select
  using (is_active = true);

-- Plan features table
create table public.plan_features (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid references public.plans(id) on delete cascade not null,
  feature_key text not null,
  value text not null,
  unique(plan_id, feature_key)
);

alter table public.plan_features enable row level security;

create policy "Anyone can read plan features"
  on public.plan_features for select
  using (true);

-- Seed plans
insert into public.plans (name, display_name, description, sort_order) values
  ('free', 'Free', 'Perfect for solo travelers', 0),
  ('pro', 'Pro', 'For power travelers and groups', 1);

-- Seed plan features
insert into public.plan_features (plan_id, feature_key, value)
select p.id, f.feature_key, f.value
from public.plans p
cross join (values
  ('ai_generation', 'false'),
  ('collaboration', 'false'),
  ('max_trips', '5'),
  ('cost_splitting', 'false'),
  ('themes', 'false'),
  ('export', 'false')
) as f(feature_key, value)
where p.name = 'free';

insert into public.plan_features (plan_id, feature_key, value)
select p.id, f.feature_key, f.value
from public.plans p
cross join (values
  ('ai_generation', 'true'),
  ('collaboration', 'true'),
  ('max_trips', 'unlimited'),
  ('cost_splitting', 'true'),
  ('themes', 'true'),
  ('export', 'true')
) as f(feature_key, value)
where p.name = 'pro';

-- Alter profiles: add plan_id + Stripe columns
alter table public.profiles
  add column plan_id uuid references public.plans(id),
  add column stripe_customer_id text unique,
  add column stripe_subscription_id text unique,
  add column subscription_status text,
  add column current_period_end timestamptz;

-- Backfill plan_id from existing plan column
update public.profiles
set plan_id = (select id from public.plans where plans.name = profiles.plan);

-- Make plan_id NOT NULL after backfill
alter table public.profiles
  alter column plan_id set not null;

-- Update handle_new_user trigger to set plan_id to free plan
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name, avatar_url, plan_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', ''),
    (select id from public.plans where name = 'free')
  );
  return new;
end;
$$ language plpgsql security definer;

-- Drop old plan column
alter table public.profiles drop column plan;
