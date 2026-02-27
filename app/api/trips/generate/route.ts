import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateTrip } from "@/lib/ai/generate-trip";
import { enrichActivitiesWithPlaces } from "@/lib/ai/places";
import { z } from "zod";
import { tripVibes, tripPaces, tripBudgets } from "@/lib/ai/types";

const requestSchema = z.object({
  destination: z.string().min(1),
  startDate: z.string(),
  endDate: z.string(),
  travelers: z.number().min(1).max(50),
  vibes: z.array(z.enum(tripVibes)).min(1),
  pace: z.enum(tripPaces),
  budget: z.enum(tripBudgets),
  locale: z.enum(["en", "pt-BR"]),
});

export async function POST(request: NextRequest) {
  try {
    // Auth check
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Plan check
    const { data: profile } = await supabase
      .from("profiles")
      .select("plan")
      .eq("id", user.id)
      .single();

    if (profile?.plan !== "pro") {
      return NextResponse.json({ error: "Pro plan required" }, { status: 403 });
    }

    // Parse input
    const body = await request.json();
    const input = requestSchema.parse(body);

    // Generate trip via OpenAI
    const generated = await generateTrip(input);

    // Enrich activities with Google Places data
    const enrichedDays = await enrichActivitiesWithPlaces(generated.days);

    return NextResponse.json({
      title: generated.title,
      days: enrichedDays,
      checklist: generated.checklist,
      costs: generated.costs,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input", details: error.errors }, { status: 400 });
    }
    console.error("Trip generation error:", error);
    return NextResponse.json({ error: "Failed to generate trip" }, { status: 500 });
  }
}
