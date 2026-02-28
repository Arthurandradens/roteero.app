import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import DashboardHeader from "@/components/DashboardHeader";
import TripEditorSidebar from "@/components/trip-editor/TripEditorSidebar";
import ScheduleEditor from "@/components/trip-editor/ScheduleEditor";
import ChecklistEditor from "@/components/trip-editor/ChecklistEditor";
import CostEditor from "@/components/trip-editor/CostEditor";
import { getUserTripRole } from "@/lib/roles";
import type {
  TripSection,
  TripDayWithActivities,
  ChecklistItem,
  CostItem,
  TripMemberWithProfile,
  TripInvitation,
  ActivityCommentWithProfile,
  ActivityVoteSummary,
  TripRole,
} from "@/lib/types/database";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function TripEditPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Check role — null means no access
  const role = await getUserTripRole(id, user.id);
  if (!role) notFound();

  // Fetch trip without owner filter (RLS handles access)
  const { data: trip } = await supabase
    .from("trips")
    .select("*")
    .eq("id", id)
    .single();

  if (!trip) notFound();

  const [sectionsRes, daysRes, checklistRes, costsRes, membersRes, invitationsRes] = await Promise.all([
    supabase.from("trip_sections").select("*").eq("trip_id", id).order("position"),
    supabase.from("trip_days").select("*").eq("trip_id", id).order("position"),
    supabase.from("checklist_items").select("*").eq("trip_id", id).order("position"),
    supabase.from("cost_items").select("*").eq("trip_id", id).order("position"),
    supabase
      .from("trip_members")
      .select("*, profile:profiles(display_name, avatar_url)")
      .eq("trip_id", id)
      .not("accepted_at", "is", null),
    supabase
      .from("trip_invitations")
      .select("*")
      .eq("trip_id", id)
      .eq("status", "pending"),
  ]);

  const sections = (sectionsRes.data ?? []) as TripSection[];
  const days = (daysRes.data ?? []) as TripDayWithActivities[];
  const checklist = (checklistRes.data ?? []) as ChecklistItem[];
  const costs = (costsRes.data ?? []) as CostItem[];
  const members = (membersRes.data ?? []) as TripMemberWithProfile[];
  const pendingInvitations = (invitationsRes.data ?? []) as TripInvitation[];

  // Fetch activities for each day, including votes and comments
  const voteSummaries: Record<string, ActivityVoteSummary> = {};
  const activityComments: Record<string, ActivityCommentWithProfile[]> = {};

  for (const day of days) {
    const { data: activities } = await supabase
      .from("activities")
      .select("*")
      .eq("day_id", day.id)
      .order("position");
    day.activities = activities ?? [];

    for (const activity of day.activities) {
      // Fetch votes for this activity
      const { data: votes } = await supabase
        .from("activity_votes")
        .select("*")
        .eq("activity_id", activity.id);

      const allVotes = votes ?? [];
      const interested = allVotes.filter((v) => v.vote === true).length;
      const notInterested = allVotes.filter((v) => v.vote === false).length;
      const userVoteRow = allVotes.find((v) => v.user_id === user.id);

      voteSummaries[activity.id] = {
        activity_id: activity.id,
        interested,
        not_interested: notInterested,
        user_vote: userVoteRow ? userVoteRow.vote : null,
      };

      // Fetch comments for this activity
      const { data: comments } = await supabase
        .from("activity_comments")
        .select("*, profile:profiles(display_name, avatar_url)")
        .eq("activity_id", activity.id)
        .order("created_at", { ascending: false });

      activityComments[activity.id] = (comments ?? []) as ActivityCommentWithProfile[];
    }
  }

  const enabledSections = new Set(
    sections.filter((s) => s.enabled).map((s) => s.type)
  );

  return (
    <div className="min-h-screen bg-sand-light">
      <DashboardHeader />
      <div className="max-w-6xl mx-auto px-4 py-8 flex gap-8">
        <TripEditorSidebar
          trip={trip}
          sections={sections}
          role={role}
          members={members}
          pendingInvitations={pendingInvitations}
        />
        <main className="flex-1 space-y-8">
          {enabledSections.has("schedule") && (
            <ScheduleEditor tripId={trip.id} days={days} role={role} currentUserId={user.id} voteSummaries={voteSummaries} activityComments={activityComments} />
          )}
          {enabledSections.has("checklist") && (
            <ChecklistEditor tripId={trip.id} items={checklist} role={role} />
          )}
          {enabledSections.has("cost") && (
            <CostEditor tripId={trip.id} items={costs} role={role} />
          )}
        </main>
      </div>
    </div>
  );
}
