import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ suggestions: [] }, { status: 401 });
    }

    const query = request.nextUrl.searchParams.get("q") || "";
    if (query.length < 3) {
      return NextResponse.json({ suggestions: [] });
    }

    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey) {
      console.error("GOOGLE_PLACES_API_KEY is not set");
      return NextResponse.json({ suggestions: [] }, { status: 500 });
    }

    const response = await fetch(
      "https://places.googleapis.com/v1/places:autocomplete",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
        },
        body: JSON.stringify({
          input: query,
          includedPrimaryTypes: ["locality", "administrative_area_level_1", "country"],
        }),
      }
    );

    if (!response.ok) {
      console.error("Places API error:", response.status, await response.text());
      return NextResponse.json({ suggestions: [] });
    }

    const data = await response.json();

    const suggestions = (data.suggestions || [])
      .filter((s: Record<string, unknown>) => s.placePrediction)
      .map((s: { placePrediction: { text: { text: string }; placeId: string } }) => ({
        description: s.placePrediction.text.text,
        placeId: s.placePrediction.placeId,
      }));

    return NextResponse.json({ suggestions });
  } catch (error) {
    console.error("Autocomplete error:", error);
    return NextResponse.json({ suggestions: [] }, { status: 500 });
  }
}
