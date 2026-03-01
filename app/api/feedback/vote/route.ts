import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { activityId, vote } = await request.json();
  if (!activityId) return NextResponse.json({ error: "Missing activityId" }, { status: 400 });

  const { data: existing } = await supabase
    .from("activity_votes")
    .select("id, vote")
    .eq("activity_id", activityId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    if (existing.vote === vote) {
      await supabase.from("activity_votes").delete().eq("id", existing.id);
    } else {
      await supabase.from("activity_votes").update({ vote }).eq("id", existing.id);
    }
  } else {
    await supabase.from("activity_votes").insert({
      activity_id: activityId,
      user_id: user.id,
      vote,
    });
  }

  return NextResponse.json({ ok: true });
}
