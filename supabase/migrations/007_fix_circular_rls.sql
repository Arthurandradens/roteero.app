-- Fix circular RLS between trips and trip_members
-- The original policies created a cycle:
--   trips policy -> subquery on trip_members -> trip_members policy -> subquery on trips -> ...
-- PostgreSQL rejects queries when it detects this infinite loop.
-- Fix: use security definer functions that bypass RLS, breaking the cycle.

-- Helper: check if user owns a trip (security definer bypasses RLS)
create or replace function public.is_trip_owner(p_trip_id uuid, p_user_id uuid)
returns boolean as $$
  select exists(
    select 1 from public.trips where id = p_trip_id and owner_id = p_user_id
  );
$$ language sql security definer stable;

-- ============================================================================
-- Fix trip_members policies: replace direct trips subqueries with is_trip_owner
-- ============================================================================

drop policy if exists "Trip owners can view all members" on public.trip_members;
create policy "Trip owners can view all members"
  on public.trip_members for select
  using (public.is_trip_owner(trip_id, auth.uid()));

drop policy if exists "Trip owners can insert members" on public.trip_members;
create policy "Trip owners can insert members"
  on public.trip_members for insert
  with check (public.is_trip_owner(trip_id, auth.uid()));

drop policy if exists "Trip owners can delete members" on public.trip_members;
create policy "Trip owners can delete members"
  on public.trip_members for delete
  using (public.is_trip_owner(trip_id, auth.uid()));

-- ============================================================================
-- Fix trips policy: replace direct trip_members subquery with is_trip_member
-- ============================================================================

drop policy if exists "Members can view trips they belong to" on public.trips;
create policy "Members can view trips they belong to"
  on public.trips for select
  using (public.is_trip_member(id, auth.uid()));

-- ============================================================================
-- Fix trip_invitations policy: replace direct trips subquery with is_trip_owner
-- ============================================================================

drop policy if exists "Trip owners can manage invitations" on public.trip_invitations;
create policy "Trip owners can manage invitations"
  on public.trip_invitations for all
  using (public.is_trip_owner(trip_id, auth.uid()));
