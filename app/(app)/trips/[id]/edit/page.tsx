import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import DashboardHeader from "@/components/DashboardHeader";
import TripEditorSidebar from "@/components/trip-editor/TripEditorSidebar";
import ScheduleEditor from "@/components/trip-editor/ScheduleEditor";
import ChecklistEditor from "@/components/trip-editor/ChecklistEditor";
import CostEditor from "@/components/trip-editor/CostEditor";
import type { TripSection, TripDayWithActivities, ChecklistItem, CostItem } from "@/lib/types/database";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function TripEditPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: trip } = await supabase
    .from("trips")
    .select("*")
    .eq("id", id)
    .eq("owner_id", user.id)
    .single();

  if (!trip) notFound();

  const [sectionsRes, daysRes, checklistRes, costsRes] = await Promise.all([
    supabase.from("trip_sections").select("*").eq("trip_id", id).order("position"),
    supabase.from("trip_days").select("*").eq("trip_id", id).order("position"),
    supabase.from("checklist_items").select("*").eq("trip_id", id).order("position"),
    supabase.from("cost_items").select("*").eq("trip_id", id).order("position"),
  ]);

  const sections = (sectionsRes.data ?? []) as TripSection[];
  const days = (daysRes.data ?? []) as TripDayWithActivities[];
  const checklist = (checklistRes.data ?? []) as ChecklistItem[];
  const costs = (costsRes.data ?? []) as CostItem[];

  // Fetch activities for each day
  for (const day of days) {
    const { data: activities } = await supabase
      .from("activities")
      .select("*")
      .eq("day_id", day.id)
      .order("position");
    day.activities = activities ?? [];
  }

  const enabledSections = new Set(
    sections.filter((s) => s.enabled).map((s) => s.type)
  );

  return (
    <div className="min-h-screen bg-sand-light">
      <DashboardHeader />
      <div className="max-w-6xl mx-auto px-4 py-8 flex gap-8">
        <TripEditorSidebar trip={trip} sections={sections} />
        <main className="flex-1 space-y-8">
          {enabledSections.has("schedule") && (
            <ScheduleEditor tripId={trip.id} days={days} />
          )}
          {enabledSections.has("checklist") && (
            <ChecklistEditor tripId={trip.id} items={checklist} />
          )}
          {enabledSections.has("cost") && (
            <CostEditor tripId={trip.id} items={costs} />
          )}
        </main>
      </div>
    </div>
  );
}
