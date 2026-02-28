import { createClient } from "@/lib/supabase/server";
import type { TripRole } from "@/lib/types/database";

export async function getUserTripRole(
  tripId: string,
  userId: string
): Promise<TripRole | null> {
  const supabase = await createClient();

  // Check if owner
  const { data: trip } = await supabase
    .from("trips")
    .select("owner_id")
    .eq("id", tripId)
    .single();

  if (!trip) return null;
  if (trip.owner_id === userId) return "owner";

  // Check membership
  const { data: member } = await supabase
    .from("trip_members")
    .select("role")
    .eq("trip_id", tripId)
    .eq("user_id", userId)
    .not("accepted_at", "is", null)
    .maybeSingle();

  if (!member) return null;
  if (member.role === "editor" || member.role === "admin") return "editor";
  return "viewer";
}
