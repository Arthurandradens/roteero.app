import { NextRequest, NextResponse } from "next/server";

const NAME_PATTERN = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name");
  const maxWidth = request.nextUrl.searchParams.get("maxWidth") || "400";

  if (!name || !NAME_PATTERN.test(name)) {
    return NextResponse.json({ error: "Invalid photo name" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "API key not configured" }, { status: 500 });
  }

  try {
    const url = `https://places.googleapis.com/v1/${name}/media?key=${apiKey}&maxWidthPx=${maxWidth}&skipHttpRedirect=true`;
    const response = await fetch(url);

    if (!response.ok) {
      return NextResponse.json({ error: "Photo not found" }, { status: 404 });
    }

    const data = await response.json();
    const photoUri = data.photoUri;

    if (!photoUri) {
      return NextResponse.json({ error: "No photo URI" }, { status: 404 });
    }

    // Fetch the actual image and stream it back with cache headers
    const imageResponse = await fetch(photoUri);
    const imageBuffer = await imageResponse.arrayBuffer();

    return new NextResponse(imageBuffer, {
      headers: {
        "Content-Type": imageResponse.headers.get("Content-Type") || "image/jpeg",
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch photo" }, { status: 500 });
  }
}
