"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function addChecklistItem(tripId: string) {
  const supabase = await createClient();
  const { data: maxPos } = await supabase
    .from("checklist_items")
    .select("position")
    .eq("trip_id", tripId)
    .order("position", { ascending: false })
    .limit(1)
    .single();

  await supabase.from("checklist_items").insert({
    trip_id: tripId,
    label: "",
    emoji: "",
    position: (maxPos?.position ?? -1) + 1,
  });

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function updateChecklistItem(
  itemId: string,
  tripId: string,
  data: { label?: string; emoji?: string }
) {
  const supabase = await createClient();
  await supabase.from("checklist_items").update(data).eq("id", itemId);
  revalidatePath(`/trips/${tripId}/edit`);
}

export async function removeChecklistItem(itemId: string, tripId: string) {
  const supabase = await createClient();
  await supabase.from("checklist_items").delete().eq("id", itemId);
  revalidatePath(`/trips/${tripId}/edit`);
}
