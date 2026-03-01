# Activity Photos via Google Places API — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Show Google Places photos as thumbnails on each activity row, giving users a visual preview of the location.

**Architecture:** Store the Google Places photo resource `name` in the DB at trip generation time. Serve photos through a Next.js API proxy route (`/api/places/photo`) that keeps the API key server-side. Display 64x64 rounded thumbnails in all three schedule views.

**Tech Stack:** Google Places API (New), Next.js API routes, Supabase (migration), Next.js Image component

---

### Task 1: Database Migration — Add `photo_name` Column

**Files:**
- Create: `supabase/migrations/008_add_activity_photo_name.sql`

**Step 1: Create migration file**

```sql
ALTER TABLE public.activities ADD COLUMN photo_name text;
```

**Step 2: Apply migration locally**

Run: `npx supabase db push` (or apply via Supabase dashboard)

**Step 3: Commit**

```bash
git add supabase/migrations/008_add_activity_photo_name.sql
git commit -m "feat: add photo_name column to activities table"
```

---

### Task 2: Update TypeScript Types

**Files:**
- Modify: `lib/types/database.ts:136-146`

**Step 1: Add `photo_name` to Activity interface**

In `lib/types/database.ts`, add `photo_name: string | null;` to the `Activity` interface after the `place_id` field:

```typescript
export interface Activity {
  id: string;
  day_id: string;
  time: string;
  title: string;
  location: string;
  description: string;
  maps_query: string;
  place_id: string | null;
  photo_name: string | null;
  position: number;
}
```

**Step 2: Commit**

```bash
git add lib/types/database.ts
git commit -m "feat: add photo_name to Activity type"
```

---

### Task 3: Update Places Enrichment to Fetch Photo Names

**Files:**
- Modify: `lib/ai/places.ts`

**Step 1: Update `lookupPlace` to request photos**

Add `places.photos` to the field mask and return the first photo name:

```typescript
interface PlaceResult {
  place_id: string;
  formatted_address: string;
  photo_name: string | null;
}

export async function lookupPlace(query: string): Promise<PlaceResult | null> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) return null;

  try {
    const response = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "places.id,places.formattedAddress,places.photos",
        },
        body: JSON.stringify({ textQuery: query }),
      }
    );

    if (!response.ok) return null;

    const data = await response.json();
    const place = data.places?.[0];
    if (!place) return null;

    return {
      place_id: place.id,
      formatted_address: place.formattedAddress,
      photo_name: place.photos?.[0]?.name ?? null,
    };
  } catch {
    return null;
  }
}
```

**Step 2: Update `enrichActivitiesWithPlaces` return type**

Add `photo_name` to the activity return object:

```typescript
export async function enrichActivitiesWithPlaces(
  days: Array<{
    label: string;
    activities: Array<{
      time: string;
      title: string;
      location: string;
      description: string;
      place_query: string;
    }>;
  }>
): Promise<
  Array<{
    label: string;
    activities: Array<{
      time: string;
      title: string;
      location: string;
      description: string;
      maps_query: string;
      place_id: string | null;
      photo_name: string | null;
    }>;
  }>
> {
  const enrichedDays = [];

  for (const day of days) {
    const enrichedActivities = await Promise.all(
      day.activities.map(async (act) => {
        const place = await lookupPlace(act.place_query);
        return {
          time: act.time,
          title: act.title,
          location: place?.formatted_address || act.location,
          description: act.description,
          maps_query: act.place_query,
          place_id: place?.place_id || null,
          photo_name: place?.photo_name || null,
        };
      })
    );

    enrichedDays.push({
      label: day.label,
      activities: enrichedActivities,
    });
  }

  return enrichedDays;
}
```

**Step 3: Commit**

```bash
git add lib/ai/places.ts
git commit -m "feat: fetch photo_name during places enrichment"
```

---

### Task 4: Update `saveGeneratedTrip` to Persist `photo_name`

**Files:**
- Modify: `lib/actions/trips.ts:81-163`

**Step 1: Add `photo_name` to the function signature and insert**

Update the `days` type in the `saveGeneratedTrip` parameter to include `photo_name`:

```typescript
days: Array<{
    label: string;
    activities: Array<{
      time: string;
      title: string;
      location: string;
      description: string;
      maps_query: string;
      place_id: string | null;
      photo_name: string | null;
    }>;
  }>;
```

Update the activity mapping (around line 151) to include `photo_name`:

```typescript
const activities = day.activities.map((act, actIdx) => ({
  day_id: insertedDay.id,
  time: act.time,
  title: act.title,
  location: act.location,
  description: act.description,
  maps_query: act.maps_query,
  place_id: act.place_id,
  photo_name: act.photo_name,
  position: actIdx,
}));
```

**Step 2: Commit**

```bash
git add lib/actions/trips.ts
git commit -m "feat: persist photo_name when saving generated trips"
```

---

### Task 5: Create Photo Proxy API Route

**Files:**
- Create: `app/api/places/photo/route.ts`

**Step 1: Create the proxy route**

```typescript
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
```

**Step 2: Verify it works**

Run: `npm run dev`
Test: `curl -I "http://localhost:3000/api/places/photo?name=places/SOME_PLACE_ID/photos/SOME_PHOTO_REF&maxWidth=200"`
Expected: 200 with image content-type

**Step 3: Commit**

```bash
git add app/api/places/photo/route.ts
git commit -m "feat: add Places photo proxy API route"
```

---

### Task 6: Add Photo Thumbnail to `ScheduleSectionView` (Public Trip View)

**Files:**
- Modify: `components/trip-view/ScheduleSectionView.tsx`

**Step 1: Add thumbnail to activity rows**

Import `Image` from `next/image`. In the activity row div, add a thumbnail before the time/content:

```tsx
import Image from "next/image";
```

Inside the activity `<div>` (the one with `px-6 py-5 flex`), add the thumbnail as the first child:

```tsx
{act.photo_name && (
  <div className="shrink-0 w-16 h-16 rounded-lg overflow-hidden bg-muted">
    <Image
      src={`/api/places/photo?name=${encodeURIComponent(act.photo_name)}&maxWidth=128`}
      alt={act.title}
      width={64}
      height={64}
      className="w-full h-full object-cover"
    />
  </div>
)}
```

**Step 2: Verify visually**

Run: `npm run dev`, navigate to a public trip page with activities that have `photo_name` values.

**Step 3: Commit**

```bash
git add components/trip-view/ScheduleSectionView.tsx
git commit -m "feat: show place photo thumbnails in trip view"
```

---

### Task 7: Add Photo Thumbnail to `ScheduleEditor` (View Mode)

**Files:**
- Modify: `components/trip-editor/ScheduleEditor.tsx`

**Step 1: Update local Activity interface**

Add `photo_name` to the local `Activity` interface (line 16-24):

```typescript
interface Activity {
  id: string;
  time: string;
  title: string;
  location: string;
  description: string;
  maps_query: string;
  place_id: string | null;
  photo_name: string | null;
}
```

**Step 2: Add thumbnail to view-mode activity rows**

Import `Image` from `next/image`. In the non-editing branch (the `<div className="px-5 py-4 space-y-2">` around line 223), wrap content in a flex container with the thumbnail:

```tsx
<div className="px-5 py-4 flex gap-4">
  {act.photo_name && (
    <div className="shrink-0 w-16 h-16 rounded-lg overflow-hidden bg-muted">
      <Image
        src={`/api/places/photo?name=${encodeURIComponent(act.photo_name)}&maxWidth=128`}
        alt={act.title}
        width={64}
        height={64}
        className="w-full h-full object-cover"
      />
    </div>
  )}
  <div className="flex-1 space-y-2">
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5 shrink-0">
        <Clock className="w-4 h-4 text-[hsl(var(--ocean))]" />
        <span className="font-body text-sm font-medium text-[hsl(var(--ocean))] w-14">{act.time}</span>
      </div>
      <span className="font-body font-semibold text-foreground">{act.title}</span>
    </div>
    {act.location && (
      <div className="flex items-center gap-1.5 pl-[4.5rem]">
        <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <span className="font-body text-sm text-muted-foreground">{act.location}</span>
      </div>
    )}
    {act.description && (
      <p className="font-body text-sm text-muted-foreground pl-[4.5rem]">{act.description}</p>
    )}
  </div>
</div>
```

**Step 3: Commit**

```bash
git add components/trip-editor/ScheduleEditor.tsx
git commit -m "feat: show place photo thumbnails in schedule editor"
```

---

### Task 8: Add Photo Thumbnail to `ScheduleSection` (Homepage)

**Files:**
- Modify: `components/ScheduleSection.tsx`

**Step 1: Add optional `photoName` to the hardcoded Activity interface**

```typescript
interface Activity {
  time: string;
  title: string;
  location: string;
  description: string;
  mapsQuery: string;
  photoName?: string;
}
```

**Step 2: Add thumbnail to activity rows**

Import `Image` from `next/image`. In the activity row, add the thumbnail before the time div:

```tsx
{act.photoName && (
  <div className="shrink-0 w-16 h-16 rounded-lg overflow-hidden bg-muted">
    <Image
      src={`/api/places/photo?name=${encodeURIComponent(act.photoName)}&maxWidth=128`}
      alt={act.title}
      width={64}
      height={64}
      className="w-full h-full object-cover"
    />
  </div>
)}
```

**Step 3: Populate photo names for hardcoded activities**

This requires running a one-time script or manually looking up photo names for the hardcoded Florianopolis activities using the Places API. This can be done by temporarily calling the `/api/places/photo` route with known place queries, or by adding photo names after testing with real data.

For now, leave `photoName` undefined on the hardcoded activities — the UI gracefully falls back to no image. Photo names can be populated later.

**Step 4: Commit**

```bash
git add components/ScheduleSection.tsx
git commit -m "feat: support place photo thumbnails on homepage schedule"
```

---

### Task 9: Build & Lint Check

**Step 1: Run lint**

Run: `npm run lint`
Expected: No errors

**Step 2: Run build**

Run: `npm run build`
Expected: Build succeeds

**Step 3: Fix any issues found**

If there are errors, fix them before proceeding.

**Step 4: Commit any fixes**

```bash
git add -A
git commit -m "fix: resolve lint/build issues for activity photos"
```

---

### Task 10: Populate Homepage Photo Names (Optional)

**Files:**
- Modify: `components/ScheduleSection.tsx`

**Step 1: Create a temporary script to look up photo names**

Use the dev server to call the Places Text Search API for each unique `mapsQuery` in the hardcoded schedule data. Extract the `photo_name` from each result and add it to the corresponding activity in the hardcoded data.

**Step 2: Add photo names to hardcoded activities**

Update the `schedule` array with actual `photoName` values from the API responses.

**Step 3: Commit**

```bash
git add components/ScheduleSection.tsx
git commit -m "feat: add photo names to homepage hardcoded activities"
```
