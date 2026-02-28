-- ============================================================================
-- 005_collaboration.sql
-- Adds collaboration tables, helper functions, and RLS policies
-- ============================================================================

-- ============================================================================
-- 1. New tables
-- ============================================================================

-- Trip invitations
create table public.trip_invitations (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  invited_by uuid references public.profiles(id) on delete cascade not null,
  email text not null,
  role text not null default 'viewer' check (role in ('viewer', 'editor')),
  token text unique not null default encode(gen_random_bytes(32), 'hex'),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique(trip_id, email)
);

alter table public.trip_invitations enable row level security;

-- Activity comments
create table public.activity_comments (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references public.activities(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  content text not null check (char_length(content) >= 1 and char_length(content) <= 1000),
  created_at timestamptz not null default now()
);

alter table public.activity_comments enable row level security;

-- Activity votes
create table public.activity_votes (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references public.activities(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  vote boolean not null,
  created_at timestamptz not null default now(),
  unique(activity_id, user_id)
);

alter table public.activity_votes enable row level security;

-- ============================================================================
-- 2. Helper functions
-- ============================================================================

create or replace function public.is_trip_member(p_trip_id uuid, p_user_id uuid)
returns boolean
language sql security definer stable
as $$
  select exists (
    select 1 from public.trips
    where id = p_trip_id and owner_id = p_user_id
  )
  or exists (
    select 1 from public.trip_members
    where trip_id = p_trip_id
      and user_id = p_user_id
      and accepted_at is not null
  );
$$;

create or replace function public.is_trip_editor(p_trip_id uuid, p_user_id uuid)
returns boolean
language sql security definer stable
as $$
  select exists (
    select 1 from public.trips
    where id = p_trip_id and owner_id = p_user_id
  )
  or exists (
    select 1 from public.trip_members
    where trip_id = p_trip_id
      and user_id = p_user_id
      and accepted_at is not null
      and role in ('editor', 'admin')
  );
$$;

-- ============================================================================
-- 3. RLS policies for trip_members
-- ============================================================================

create policy "Users can view own memberships"
  on public.trip_members for select
  using (user_id = auth.uid());

create policy "Trip owners can view all members"
  on public.trip_members for select
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_members.trip_id
        and trips.owner_id = auth.uid()
    )
  );

create policy "Trip owners can insert members"
  on public.trip_members for insert
  with check (
    exists (
      select 1 from public.trips
      where trips.id = trip_members.trip_id
        and trips.owner_id = auth.uid()
    )
  );

create policy "Trip owners can delete members"
  on public.trip_members for delete
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_members.trip_id
        and trips.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 4. RLS policies for trip_invitations
-- ============================================================================

create policy "Trip owners can manage invitations"
  on public.trip_invitations for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_invitations.trip_id
        and trips.owner_id = auth.uid()
    )
  );

-- Users can read invitations sent to their email (for acceptance flow)
-- The acceptInvitation server action looks up by token, and the user's email must match
create policy "Users can read invitations for their email"
  on public.trip_invitations for select
  using (
    email = (select auth.email())
  );

-- ============================================================================
-- 5. RLS policy for trips: members can view
-- ============================================================================

create policy "Members can view trips they belong to"
  on public.trips for select
  using (
    exists (
      select 1 from public.trip_members
      where trip_members.trip_id = trips.id
        and trip_members.user_id = auth.uid()
        and trip_members.accepted_at is not null
    )
  );

-- ============================================================================
-- 6. RLS policy for trips: editors can update
-- ============================================================================

create policy "Editors can update trips they belong to"
  on public.trips for update
  using (
    public.is_trip_editor(trips.id, auth.uid())
  );

-- ============================================================================
-- 7. RLS policies for trip content tables (members view, editors modify)
-- ============================================================================

-- trip_sections
create policy "Members can view trip sections"
  on public.trip_sections for select
  using (public.is_trip_member(trip_sections.trip_id, auth.uid()));

create policy "Editors can insert trip sections"
  on public.trip_sections for insert
  with check (public.is_trip_editor(trip_sections.trip_id, auth.uid()));

create policy "Editors can update trip sections"
  on public.trip_sections for update
  using (public.is_trip_editor(trip_sections.trip_id, auth.uid()));

create policy "Editors can delete trip sections"
  on public.trip_sections for delete
  using (public.is_trip_editor(trip_sections.trip_id, auth.uid()));

-- trip_days
create policy "Members can view trip days"
  on public.trip_days for select
  using (public.is_trip_member(trip_days.trip_id, auth.uid()));

create policy "Editors can insert trip days"
  on public.trip_days for insert
  with check (public.is_trip_editor(trip_days.trip_id, auth.uid()));

create policy "Editors can update trip days"
  on public.trip_days for update
  using (public.is_trip_editor(trip_days.trip_id, auth.uid()));

create policy "Editors can delete trip days"
  on public.trip_days for delete
  using (public.is_trip_editor(trip_days.trip_id, auth.uid()));

-- activities (join through trip_days to get trip_id)
create policy "Members can view activities"
  on public.activities for select
  using (
    exists (
      select 1 from public.trip_days
      where trip_days.id = activities.day_id
        and public.is_trip_member(trip_days.trip_id, auth.uid())
    )
  );

create policy "Editors can insert activities"
  on public.activities for insert
  with check (
    exists (
      select 1 from public.trip_days
      where trip_days.id = activities.day_id
        and public.is_trip_editor(trip_days.trip_id, auth.uid())
    )
  );

create policy "Editors can update activities"
  on public.activities for update
  using (
    exists (
      select 1 from public.trip_days
      where trip_days.id = activities.day_id
        and public.is_trip_editor(trip_days.trip_id, auth.uid())
    )
  );

create policy "Editors can delete activities"
  on public.activities for delete
  using (
    exists (
      select 1 from public.trip_days
      where trip_days.id = activities.day_id
        and public.is_trip_editor(trip_days.trip_id, auth.uid())
    )
  );

-- checklist_items
create policy "Members can view checklist items"
  on public.checklist_items for select
  using (public.is_trip_member(checklist_items.trip_id, auth.uid()));

create policy "Editors can insert checklist items"
  on public.checklist_items for insert
  with check (public.is_trip_editor(checklist_items.trip_id, auth.uid()));

create policy "Editors can update checklist items"
  on public.checklist_items for update
  using (public.is_trip_editor(checklist_items.trip_id, auth.uid()));

create policy "Editors can delete checklist items"
  on public.checklist_items for delete
  using (public.is_trip_editor(checklist_items.trip_id, auth.uid()));

-- cost_items
create policy "Members can view cost items"
  on public.cost_items for select
  using (public.is_trip_member(cost_items.trip_id, auth.uid()));

create policy "Editors can insert cost items"
  on public.cost_items for insert
  with check (public.is_trip_editor(cost_items.trip_id, auth.uid()));

create policy "Editors can update cost items"
  on public.cost_items for update
  using (public.is_trip_editor(cost_items.trip_id, auth.uid()));

create policy "Editors can delete cost items"
  on public.cost_items for delete
  using (public.is_trip_editor(cost_items.trip_id, auth.uid()));

-- ============================================================================
-- 8. RLS policies for activity_comments
-- ============================================================================

create policy "Members can view activity comments"
  on public.activity_comments for select
  using (
    exists (
      select 1 from public.activities
      join public.trip_days on trip_days.id = activities.day_id
      where activities.id = activity_comments.activity_id
        and public.is_trip_member(trip_days.trip_id, auth.uid())
    )
  );

create policy "Members can insert own comments"
  on public.activity_comments for insert
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.activities
      join public.trip_days on trip_days.id = activities.day_id
      where activities.id = activity_comments.activity_id
        and public.is_trip_member(trip_days.trip_id, auth.uid())
    )
  );

create policy "Users can delete own comments"
  on public.activity_comments for delete
  using (user_id = auth.uid());

-- ============================================================================
-- 9. RLS policies for activity_votes
-- ============================================================================

create policy "Members can view activity votes"
  on public.activity_votes for select
  using (
    exists (
      select 1 from public.activities
      join public.trip_days on trip_days.id = activities.day_id
      where activities.id = activity_votes.activity_id
        and public.is_trip_member(trip_days.trip_id, auth.uid())
    )
  );

create policy "Members can insert own votes"
  on public.activity_votes for insert
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.activities
      join public.trip_days on trip_days.id = activities.day_id
      where activities.id = activity_votes.activity_id
        and public.is_trip_member(trip_days.trip_id, auth.uid())
    )
  );

create policy "Users can update own votes"
  on public.activity_votes for update
  using (user_id = auth.uid());

create policy "Users can delete own votes"
  on public.activity_votes for delete
  using (user_id = auth.uid());
