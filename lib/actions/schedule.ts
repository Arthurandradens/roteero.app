"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function addDay(tripId: string, date: string | null, label: string) {
  const supabase = await createClient();
  const { data: maxPos } = await supabase
    .from("trip_days")
    .select("position")
    .eq("trip_id", tripId)
    .order("position", { ascending: false })
    .limit(1)
    .single();

  await supabase.from("trip_days").insert({
    trip_id: tripId,
    date,
    label,
    position: (maxPos?.position ?? -1) + 1,
  });

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function removeDay(dayId: string, tripId: string) {
  const supabase = await createClient();
  await supabase.from("trip_days").delete().eq("id", dayId);
  revalidatePath(`/trips/${tripId}/edit`);
}

export async function addActivity(dayId: string, tripId: string) {
  const supabase = await createClient();
  const { data: maxPos } = await supabase
    .from("activities")
    .select("position")
    .eq("day_id", dayId)
    .order("position", { ascending: false })
    .limit(1)
    .single();

  await supabase.from("activities").insert({
    day_id: dayId,
    time: "",
    title: "",
    location: "",
    description: "",
    maps_query: "",
    position: (maxPos?.position ?? -1) + 1,
  });

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function updateActivity(
  activityId: string,
  tripId: string,
  data: { time?: string; title?: string; location?: string; description?: string; maps_query?: string; place_id?: string | null }
) {
  const supabase = await createClient();
  await supabase.from("activities").update(data).eq("id", activityId);
  revalidatePath(`/trips/${tripId}/edit`);
}

export async function removeActivity(activityId: string, tripId: string) {
  const supabase = await createClient();
  await supabase.from("activities").delete().eq("id", activityId);
  revalidatePath(`/trips/${tripId}/edit`);
}
