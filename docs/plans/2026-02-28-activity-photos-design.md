# Activity Photos via Google Places API — Design

## Goal

Add place photos as thumbnails on each activity row across all schedule views, giving users a visual preview of each activity's location.

## Approach

Store the Google Places photo resource `name` in the database at enrichment time. Serve photos through a Next.js API proxy route that keeps the API key server-side and handles caching.

## Data Layer

### DB Migration

Add `photo_name TEXT` column to `activities` table (nullable, default null).

### Type Update

Add `photo_name: string | null` to the `Activity` interface in `lib/types/database.ts`.

## Enrichment

Update `enrichActivitiesWithPlaces` in `lib/ai/places.ts`:
- Add `places.photos` to the `X-Goog-FieldMask` in the `searchText` call
- Extract the first photo's `name` from `places[0].photos[0].name`
- Return `photo_name` alongside existing `place_id` and `maps_query`

## API Proxy Route

`/api/places/photo/route.ts`:
- GET with query param `?name=places/xxx/photos/yyy&maxWidth=400`
- Validate `name` matches pattern `^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$`
- Fetch `https://places.googleapis.com/v1/{name}/media?key={SERVER_KEY}&maxWidthPx={maxWidth}&skipHttpRedirect=true`
- Return the `photoUri` from the JSON response (or redirect to it)
- Set `Cache-Control: public, max-age=86400` (24h browser cache)

## UI Changes

All three schedule views get a 64x64 rounded thumbnail on the left of each activity row:
1. `ScheduleSection.tsx` (homepage hardcoded) — add static `photoName` values
2. `ScheduleSectionView.tsx` (public trip view) — use `photo_name` from DB
3. `ScheduleEditor.tsx` (editor) — use `photo_name` from DB

Fallback: when `photo_name` is null, show existing layout without image (no placeholder).

Image source: `/api/places/photo?name={photo_name}&maxWidth=128` (2x for retina).

## Config

No `next.config.ts` changes needed — proxy route serves the image.
