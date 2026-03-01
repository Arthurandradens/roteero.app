import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { sectionId, enabled } = await request.json();
  if (!sectionId) return NextResponse.json({ error: "Missing sectionId" }, { status: 400 });

  const { error } = await supabase.from("trip_sections").update({ enabled }).eq("id", sectionId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
