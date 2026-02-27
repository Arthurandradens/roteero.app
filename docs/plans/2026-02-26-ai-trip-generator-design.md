# AI Trip Generator — Design

**Date:** 2026-02-26
**Feature:** AI-powered trip generation (Pro plan)
**AI Provider:** OpenAI GPT-4o-mini
**Maps:** Google Places API

## Overview

A multi-step onboarding wizard replaces the `/trips/new` form for Pro users. Collects preferences, calls OpenAI to generate a complete trip (schedule + checklist + costs), validates locations via Google Places API, saves to database. User lands in the editor with a fully populated trip.

## User Flow

```
/trips/new
  ├─ Free user → current simple form (title, destination, dates)
  └─ Pro user → wizard:
       Step 1: Destination & Dates
         - Where? (text input with Google Places autocomplete)
         - When? (date range picker)
         - How many travelers?
       Step 2: Preferences
         - Trip vibe: Adventure / Relaxation / Culture / Foodie / Nightlife / Family (multi-select)
         - Pace: Packed / Balanced / Chill
         - Budget: Budget / Mid-range / Luxury
       Step 3: Generating...
         - Animated loading state
         - AI generates schedule + checklist + costs
         - Places validated via Google Places API
       Step 4: Preview & Confirm
         - Show generated itinerary summary
         - "Looks good" → save to DB → redirect to editor
         - "Regenerate" → go back to Step 3
```

## AI Generation

**Model:** GPT-4o-mini (fast, cheap, structured output)

**Prompt:** System prompt instructs structured JSON output:

```ts
{
  title: string;               // Generated trip title
  days: Array<{
    label: string;             // "Downtown & Historic Center"
    activities: Array<{
      time: string;            // "09:00"
      title: string;           // "Visit Ponte Hercílio Luz"
      location: string;        // "Ponte Hercílio Luz, Florianópolis"
      description: string;     // "Iconic suspension bridge..."
      place_query: string;     // For Places API lookup
    }>;
  }>;
  checklist: Array<{
    emoji: string;
    label: string;
  }>;
  costs: Array<{
    label: string;
    amount: number;
    per_person: boolean;
    emoji: string;
  }>;
}
```

**Post-processing:** Batch-validate all `place_query` values against Google Places API. Store `place_id` and formatted address. Build Maps links from place_id.

## API Architecture

```
Client (wizard form)
  → POST /api/trips/generate  (Next.js Route Handler)
    → OpenAI GPT-4o-mini (structured JSON output)
    → Google Places API (batch validate locations)
    ← Return generated trip JSON
  → POST server action: saveGeneratedTrip()
    → Insert trip + days + activities + checklist + costs to Supabase
    ← Redirect to /trips/{id}/edit
```

## Database Changes

Add `place_id` to activities:

```sql
ALTER TABLE public.activities ADD COLUMN place_id text;
```

Maps link logic: if `place_id` exists → `https://www.google.com/maps/place/?q=place_id:{place_id}`, else fall back to `maps_query` search URL.

## Gating

- Free users: see wizard but Step 2+ shows "Pro feature" badge + upgrade CTA. Get current simple form.
- Pro users: full wizard access.
- Rate limit: max 10 AI generations per day per user.

## Environment Variables

```
OPENAI_API_KEY=sk-...
GOOGLE_PLACES_API_KEY=...
```

## Tech Stack

- `openai` npm package for GPT API
- Google Places API (New) via fetch
- Zod for validating AI response shape
- Next.js Route Handler for the generation endpoint
- Server action for saving to Supabase
