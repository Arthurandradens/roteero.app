"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function addCostItem(tripId: string) {
  const supabase = await createClient();
  const { data: maxPos } = await supabase
    .from("cost_items")
    .select("position")
    .eq("trip_id", tripId)
    .order("position", { ascending: false })
    .limit(1)
    .single();

  await supabase.from("cost_items").insert({
    trip_id: tripId,
    label: "",
    amount: 0,
    position: (maxPos?.position ?? -1) + 1,
  });

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function updateCostItem(
  itemId: string,
  tripId: string,
  data: { label?: string; amount?: number; currency?: string; per_person?: boolean }
) {
  const supabase = await createClient();
  await supabase.from("cost_items").update(data).eq("id", itemId);
  revalidatePath(`/trips/${tripId}/edit`);
}

export async function removeCostItem(itemId: string, tripId: string) {
  const supabase = await createClient();
  await supabase.from("cost_items").delete().eq("id", itemId);
  revalidatePath(`/trips/${tripId}/edit`);
}
