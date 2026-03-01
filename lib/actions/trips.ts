"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fetchDestinationImage } from "@/lib/unsplash";

const createTripSchema = z.object({
  title: z.string().min(1, "Title is required").max(100),
  destination: z.string().max(200).default(""),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

export async function createTrip(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = createTripSchema.safeParse({
    title: formData.get("title"),
    destination: formData.get("destination"),
    start_date: formData.get("start_date") || undefined,
    end_date: formData.get("end_date") || undefined,
  });

  if (!parsed.success) {
    throw new Error("Validation failed");
  }

  const { data: trip, error } = await supabase
    .from("trips")
    .insert({
      owner_id: user.id,
      title: parsed.data.title,
      destination: parsed.data.destination,
      start_date: parsed.data.start_date || null,
      end_date: parsed.data.end_date || null,
    })
    .select()
    .single();

  if (error || !trip) {
    throw new Error(error?.message ?? "Failed to create trip");
  }

  // Fetch cover image from Unsplash
  const coverImageUrl = await fetchDestinationImage(parsed.data.destination);
  if (coverImageUrl) {
    await supabase.from("trips").update({ cover_image_url: coverImageUrl }).eq("id", trip.id);
  }

  // Create default sections
  await supabase.from("trip_sections").insert([
    { trip_id: trip.id, type: "schedule", enabled: true, position: 0 },
    { trip_id: trip.id, type: "checklist", enabled: true, position: 1 },
    { trip_id: trip.id, type: "cost", enabled: true, position: 2 },
  ]);

  redirect(`/trips/${trip.id}/edit`);
}

export async function deleteTrip(tripId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.from("trips").delete().eq("id", tripId).eq("owner_id", user.id);
  redirect("/dashboard");
}

export async function updateTrip(
  tripId: string,
  data: { title?: string; destination?: string; start_date?: string | null; end_date?: string | null; is_public?: boolean }
) {
  const supabase = await createClient();
  await supabase.from("trips").update(data).eq("id", tripId);
}

export async function saveGeneratedTrip(data: {
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  days: Array<{
    label: string;
    activities: Array<{
      time: string;
      title: string;
      location: string;
      description: string;
      maps_query: string;
      place_id: string | null;
      photo_name: string | null;
    }>;
  }>;
  checklist: Array<{ emoji: string; label: string }>;
  costs: Array<{ label: string; amount: number; per_person: boolean; emoji: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Create trip
  const { data: trip, error } = await supabase
    .from("trips")
    .insert({
      owner_id: user.id,
      title: data.title,
      destination: data.destination,
      start_date: data.startDate,
      end_date: data.endDate,
    })
    .select()
    .single();

  if (error || !trip) throw new Error(error?.message ?? "Failed to create trip");

  // Fetch cover image from Unsplash
  const coverImageUrl = await fetchDestinationImage(data.destination);
  if (coverImageUrl) {
    await supabase.from("trips").update({ cover_image_url: coverImageUrl }).eq("id", trip.id);
  }

  // Create sections
  await supabase.from("trip_sections").insert([
    { trip_id: trip.id, type: "schedule", enabled: true, position: 0 },
    { trip_id: trip.id, type: "checklist", enabled: true, position: 1 },
    { trip_id: trip.id, type: "cost", enabled: true, position: 2 },
  ]);

  // Create days and activities
  for (let dayIdx = 0; dayIdx < data.days.length; dayIdx++) {
    const day = data.days[dayIdx];
    const dayDate = new Date(data.startDate);
    dayDate.setDate(dayDate.getDate() + dayIdx);
    const dateStr = dayDate.toISOString().split("T")[0];

    const { data: insertedDay } = await supabase
      .from("trip_days")
      .insert({
        trip_id: trip.id,
        date: dateStr,
        label: day.label,
        position: dayIdx,
      })
      .select()
      .single();

    if (insertedDay) {
      const activities = day.activities.map((act, actIdx) => ({
        day_id: insertedDay.id,
        time: act.time,
        title: act.title,
        location: act.location,
        description: act.description,
        maps_query: act.maps_query,
        place_id: act.place_id,
        photo_name: act.photo_name,
        position: actIdx,
      }));
      await supabase.from("activities").insert(activities);
    }
  }

  // Create checklist items
  if (data.checklist.length > 0) {
    const checklistItems = data.checklist.map((item, idx) => ({
      trip_id: trip.id,
      emoji: item.emoji,
      label: item.label,
      position: idx,
    }));
    await supabase.from("checklist_items").insert(checklistItems);
  }

  // Create cost items
  if (data.costs.length > 0) {
    const costItems = data.costs.map((item, idx) => ({
      trip_id: trip.id,
      label: item.label,
      amount: item.amount,
      per_person: item.per_person,
      position: idx,
    }));
    await supabase.from("cost_items").insert(costItems);
  }

  redirect(`/trips/${trip.id}/edit`);
}

export async function toggleSection(sectionId: string, tripId: string, enabled: boolean) {
  const supabase = await createClient();
  await supabase.from("trip_sections").update({ enabled }).eq("id", sectionId);
  revalidatePath(`/trips/${tripId}/edit`);
}
