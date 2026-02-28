"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const commentSchema = z.object({
  activityId: z.string().uuid(),
  content: z.string().min(1).max(1000),
});

export async function addComment(activityId: string, content: string, tripId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = commentSchema.safeParse({ activityId, content });
  if (!parsed.success) {
    throw new Error("Validation failed");
  }

  await supabase.from("activity_comments").insert({
    activity_id: parsed.data.activityId,
    user_id: user.id,
    content: parsed.data.content,
  });

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function deleteComment(commentId: string, tripId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("activity_comments")
    .delete()
    .eq("id", commentId)
    .eq("user_id", user.id);

  if (error) throw new Error("Failed to delete comment");

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function toggleVote(activityId: string, vote: boolean, tripId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: existing } = await supabase
    .from("activity_votes")
    .select("id, vote")
    .eq("activity_id", activityId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    if (existing.vote === vote) {
      // Same vote — toggle off (remove)
      await supabase.from("activity_votes").delete().eq("id", existing.id);
    } else {
      // Different vote — update
      await supabase.from("activity_votes").update({ vote }).eq("id", existing.id);
    }
  } else {
    // No existing vote — insert
    await supabase.from("activity_votes").insert({
      activity_id: activityId,
      user_id: user.id,
      vote,
    });
  }

  revalidatePath(`/trips/${tripId}/edit`);
}
