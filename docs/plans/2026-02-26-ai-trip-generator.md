# AI Trip Generator Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add an AI-powered trip generation wizard (Pro feature) that collects user preferences, generates a full trip itinerary via OpenAI GPT-4o-mini, validates locations with Google Places API, and saves the result to Supabase.

**Architecture:** Multi-step client-side wizard at `/trips/new` gated by user plan. Wizard POSTs to a Next.js Route Handler (`/api/trips/generate`) which calls OpenAI for structured JSON output, batch-validates places via Google Places API, and returns the generated trip. A server action then bulk-inserts everything into Supabase. Free users see the current simple form.

**Tech Stack:** OpenAI SDK (`openai`), Google Places API (New) via fetch, Zod for AI response validation, Next.js Route Handler, React state machine for wizard steps

---

### Task 1: Install dependencies and add environment variables

**Files:**
- Modify: `package.json` (via npm install)
- Create: `.env.local.example`

**Step 1: Install OpenAI SDK**

```bash
npm install openai
```

**Step 2: Create `.env.local.example`**

```
# AI Trip Generator (Pro feature)
OPENAI_API_KEY=sk-...
GOOGLE_PLACES_API_KEY=...
```

**Step 3: Verify build**

```bash
npm run build
```

---

### Task 2: Database migration — add `place_id` to activities

**Files:**
- Create: `supabase/migrations/003_add_activity_place_id.sql`
- Modify: `lib/types/database.ts`

**Step 1: Create migration**

```sql
ALTER TABLE public.activities ADD COLUMN place_id text;
```

**Step 2: Update Activity interface in `lib/types/database.ts`**

Add `place_id: string | null;` after `maps_query` field (line 55):

```ts
export interface Activity {
  id: string;
  day_id: string;
  time: string;
  title: string;
  location: string;
  description: string;
  maps_query: string;
  place_id: string | null;
  position: number;
}
```

**Step 3: Update `updateActivity` in `lib/actions/schedule.ts`**

Add `place_id` to the allowed update data type (line 58):

```ts
data: { time?: string; title?: string; location?: string; description?: string; maps_query?: string; place_id?: string | null }
```

**Step 4: Verify build**

```bash
npm run build
```

---

### Task 3: AI generation types and Zod schema

**Files:**
- Create: `lib/ai/types.ts`

**Step 1: Create the types and validation schema**

```ts
import { z } from "zod";

// --- Wizard input types ---

export const tripVibes = [
  "adventure",
  "relaxation",
  "culture",
  "foodie",
  "nightlife",
  "family",
] as const;
export type TripVibe = (typeof tripVibes)[number];

export const tripPaces = ["packed", "balanced", "chill"] as const;
export type TripPace = (typeof tripPaces)[number];

export const tripBudgets = ["budget", "mid-range", "luxury"] as const;
export type TripBudget = (typeof tripBudgets)[number];

export interface GenerateTripInput {
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  vibes: TripVibe[];
  pace: TripPace;
  budget: TripBudget;
  locale: "en" | "pt-BR";
}

// --- AI response schema ---

const activitySchema = z.object({
  time: z.string(),
  title: z.string(),
  location: z.string(),
  description: z.string(),
  place_query: z.string(),
});

const daySchema = z.object({
  label: z.string(),
  activities: z.array(activitySchema),
});

const checklistItemSchema = z.object({
  emoji: z.string(),
  label: z.string(),
});

const costItemSchema = z.object({
  label: z.string(),
  amount: z.number(),
  per_person: z.boolean(),
  emoji: z.string(),
});

export const generatedTripSchema = z.object({
  title: z.string(),
  days: z.array(daySchema),
  checklist: z.array(checklistItemSchema),
  costs: z.array(costItemSchema),
});

export type GeneratedTrip = z.infer<typeof generatedTripSchema>;

// --- With enriched place data ---

export interface EnrichedActivity {
  time: string;
  title: string;
  location: string;
  description: string;
  maps_query: string;
  place_id: string | null;
}

export interface EnrichedTrip {
  title: string;
  days: Array<{
    label: string;
    activities: EnrichedActivity[];
  }>;
  checklist: Array<{ emoji: string; label: string }>;
  costs: Array<{ label: string; amount: number; per_person: boolean; emoji: string }>;
}
```

**Step 2: Verify build**

```bash
npm run build
```

---

### Task 4: OpenAI trip generation service

**Files:**
- Create: `lib/ai/generate-trip.ts`

**Step 1: Create the generation function**

This function takes `GenerateTripInput`, calls OpenAI GPT-4o-mini with a structured prompt, and returns validated `GeneratedTrip`.

```ts
import OpenAI from "openai";
import { generatedTripSchema, type GenerateTripInput, type GeneratedTrip } from "./types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function buildSystemPrompt(input: GenerateTripInput): string {
  const lang = input.locale === "pt-BR" ? "Brazilian Portuguese" : "English";
  return `You are a travel planning expert. Generate a detailed trip itinerary.

RESPOND ONLY WITH VALID JSON matching this exact schema:
{
  "title": "string - creative trip title",
  "days": [
    {
      "label": "string - theme for the day, e.g. 'Downtown & Historic Center'",
      "activities": [
        {
          "time": "HH:MM format",
          "title": "string - activity name",
          "location": "string - specific place name with city",
          "description": "string - 1-2 sentence description",
          "place_query": "string - Google Maps search query for this place"
        }
      ]
    }
  ],
  "checklist": [
    { "emoji": "single emoji", "label": "string - item to pack or prepare" }
  ],
  "costs": [
    { "label": "string - expense category", "amount": number, "per_person": boolean, "emoji": "single emoji" }
  ]
}

Rules:
- All text content must be in ${lang}
- Generate one day object for each day of the trip
- Each day should have 4-8 activities with realistic times
- Activities should flow logically (morning to evening)
- Include a mix of activities based on the traveler's preferences
- place_query should be specific enough to find the exact place on Google Maps (include city/region)
- Checklist: 8-12 items relevant to the destination and season
- Costs: 5-8 categories with realistic estimates in local currency (BRL for Brazil)
- Cost amounts should reflect the budget preference
- Do NOT wrap the JSON in markdown code blocks`;
}

function buildUserPrompt(input: GenerateTripInput): string {
  const vibeLabels = input.vibes.join(", ");
  return `Plan a trip:
- Destination: ${input.destination}
- Dates: ${input.startDate} to ${input.endDate}
- Travelers: ${input.travelers} people
- Vibes: ${vibeLabels}
- Pace: ${input.pace}
- Budget: ${input.budget}`;
}

export async function generateTrip(input: GenerateTripInput): Promise<GeneratedTrip> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: buildSystemPrompt(input) },
      { role: "user", content: buildUserPrompt(input) },
    ],
    temperature: 0.8,
    max_tokens: 4000,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error("Empty response from OpenAI");

  // Parse and validate
  const parsed = JSON.parse(content);
  return generatedTripSchema.parse(parsed);
}
```

**Step 2: Verify build**

```bash
npm run build
```

---

### Task 5: Google Places API service

**Files:**
- Create: `lib/ai/places.ts`

**Step 1: Create the Places API lookup function**

Uses the Google Places API (New) `searchText` endpoint to validate place names and get place_ids.

```ts
interface PlaceResult {
  place_id: string;
  formatted_address: string;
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
          "X-Goog-FieldMask": "places.id,places.formattedAddress",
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
    };
  } catch {
    return null;
  }
}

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

**Step 2: Verify build**

```bash
npm run build
```

---

### Task 6: API Route Handler — `/api/trips/generate`

**Files:**
- Create: `app/api/trips/generate/route.ts`

**Step 1: Create the route handler**

This is the endpoint the wizard calls. It authenticates the user, checks Pro plan, rate-limits, calls OpenAI, enriches with Places API, and returns the result.

```ts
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
```

**Step 2: Verify build**

```bash
npm run build
```

---

### Task 7: Server action — `saveGeneratedTrip`

**Files:**
- Modify: `lib/actions/trips.ts`

**Step 1: Add the save action**

Add this function to `lib/actions/trips.ts` (after the existing exports). It takes the full generated trip data, bulk-inserts everything into Supabase, and redirects to the editor.

```ts
export async function saveGeneratedTrip(data: {
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  days: Array<{
    label: string;
    activities: Array<{
      time: string;
      title: string;
      location: string;
      description: string;
      maps_query: string;
      place_id: string | null;
    }>;
  }>;
  checklist: Array<{ emoji: string; label: string }>;
  costs: Array<{ label: string; amount: number; per_person: boolean; emoji: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Create trip
  const { data: trip, error } = await supabase
    .from("trips")
    .insert({
      owner_id: user.id,
      title: data.title,
      destination: data.destination,
      start_date: data.startDate,
      end_date: data.endDate,
    })
    .select()
    .single();

  if (error || !trip) throw new Error(error?.message ?? "Failed to create trip");

  // Create sections
  await supabase.from("trip_sections").insert([
    { trip_id: trip.id, type: "schedule", enabled: true, position: 0 },
    { trip_id: trip.id, type: "checklist", enabled: true, position: 1 },
    { trip_id: trip.id, type: "cost", enabled: true, position: 2 },
  ]);

  // Create days and activities
  for (let dayIdx = 0; dayIdx < data.days.length; dayIdx++) {
    const day = data.days[dayIdx];
    // Calculate date for this day
    const dayDate = new Date(data.startDate);
    dayDate.setDate(dayDate.getDate() + dayIdx);
    const dateStr = dayDate.toISOString().split("T")[0];

    const { data: insertedDay } = await supabase
      .from("trip_days")
      .insert({
        trip_id: trip.id,
        date: dateStr,
        label: day.label,
        position: dayIdx,
      })
      .select()
      .single();

    if (insertedDay) {
      const activities = day.activities.map((act, actIdx) => ({
        day_id: insertedDay.id,
        time: act.time,
        title: act.title,
        location: act.location,
        description: act.description,
        maps_query: act.maps_query,
        place_id: act.place_id,
        position: actIdx,
      }));
      await supabase.from("activities").insert(activities);
    }
  }

  // Create checklist items
  if (data.checklist.length > 0) {
    const checklistItems = data.checklist.map((item, idx) => ({
      trip_id: trip.id,
      emoji: item.emoji,
      label: item.label,
      position: idx,
    }));
    await supabase.from("checklist_items").insert(checklistItems);
  }

  // Create cost items
  if (data.costs.length > 0) {
    const costItems = data.costs.map((item, idx) => ({
      trip_id: trip.id,
      label: item.label,
      amount: item.amount,
      per_person: item.per_person,
      position: idx,
    }));
    await supabase.from("cost_items").insert(costItems);
  }

  redirect(`/trips/${trip.id}/edit`);
}
```

**Step 2: Verify build**

```bash
npm run build
```

---

### Task 8: Wizard UI — Step components

**Files:**
- Create: `components/trip-wizard/WizardStep1.tsx`
- Create: `components/trip-wizard/WizardStep2.tsx`
- Create: `components/trip-wizard/WizardStep3.tsx`
- Create: `components/trip-wizard/WizardStep4.tsx`

These are all `"use client"` components. They receive state and callbacks from the parent wizard.

**Step 1: Create `WizardStep1.tsx` — Destination & Dates**

```tsx
"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { MapPin, Calendar, Users, ArrowRight } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";

interface WizardStep1Props {
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  onChange: (data: Partial<{ destination: string; startDate: string; endDate: string; travelers: number }>) => void;
  onNext: () => void;
}

export default function WizardStep1({ destination, startDate, endDate, travelers, onChange, onNext }: WizardStep1Props) {
  const { t } = useTranslation();
  const canProceed = destination.trim() && startDate && endDate;

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="font-display text-2xl font-bold text-foreground">
          {t("wizard.step1Title")}
        </h2>
        <p className="text-muted-foreground font-body mt-2">
          {t("wizard.step1Subtitle")}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="destination" className="font-body flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" />
          {t("wizard.destination")}
        </Label>
        <Input
          id="destination"
          value={destination}
          onChange={(e) => onChange({ destination: e.target.value })}
          placeholder={t("wizard.destinationPlaceholder")}
          className="font-body h-12 text-base"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="start_date" className="font-body flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            {t("wizard.startDate")}
          </Label>
          <Input
            id="start_date"
            type="date"
            value={startDate}
            onChange={(e) => onChange({ startDate: e.target.value })}
            className="font-body h-12"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end_date" className="font-body flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            {t("wizard.endDate")}
          </Label>
          <Input
            id="end_date"
            type="date"
            value={endDate}
            onChange={(e) => onChange({ endDate: e.target.value })}
            className="font-body h-12"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="travelers" className="font-body flex items-center gap-2">
          <Users className="w-4 h-4 text-primary" />
          {t("wizard.travelers")}
        </Label>
        <Input
          id="travelers"
          type="number"
          min={1}
          max={50}
          value={travelers}
          onChange={(e) => onChange({ travelers: parseInt(e.target.value) || 1 })}
          className="font-body h-12 w-24"
        />
      </div>

      <Button
        onClick={onNext}
        disabled={!canProceed}
        className="w-full h-12 rounded-xl font-body text-base"
      >
        {t("wizard.next")}
        <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );
}
```

**Step 2: Create `WizardStep2.tsx` — Preferences**

```tsx
"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import type { TripVibe, TripPace, TripBudget } from "@/lib/ai/types";

interface WizardStep2Props {
  vibes: TripVibe[];
  pace: TripPace;
  budget: TripBudget;
  onChange: (data: Partial<{ vibes: TripVibe[]; pace: TripPace; budget: TripBudget }>) => void;
  onNext: () => void;
  onBack: () => void;
}

const vibeOptions: { value: TripVibe; emoji: string; labelKey: string }[] = [
  { value: "adventure", emoji: "🏔️", labelKey: "wizard.vibeAdventure" },
  { value: "relaxation", emoji: "🏖️", labelKey: "wizard.vibeRelaxation" },
  { value: "culture", emoji: "🏛️", labelKey: "wizard.vibeCulture" },
  { value: "foodie", emoji: "🍽️", labelKey: "wizard.vibeFoodie" },
  { value: "nightlife", emoji: "🎶", labelKey: "wizard.vibeNightlife" },
  { value: "family", emoji: "👨‍👩‍👧‍👦", labelKey: "wizard.vibeFamily" },
];

const paceOptions: { value: TripPace; emoji: string; labelKey: string }[] = [
  { value: "packed", emoji: "⚡", labelKey: "wizard.pacePacked" },
  { value: "balanced", emoji: "⚖️", labelKey: "wizard.paceBalanced" },
  { value: "chill", emoji: "🌴", labelKey: "wizard.paceChill" },
];

const budgetOptions: { value: TripBudget; emoji: string; labelKey: string }[] = [
  { value: "budget", emoji: "💰", labelKey: "wizard.budgetBudget" },
  { value: "mid-range", emoji: "💳", labelKey: "wizard.budgetMidRange" },
  { value: "luxury", emoji: "💎", labelKey: "wizard.budgetLuxury" },
];

export default function WizardStep2({ vibes, pace, budget, onChange, onNext, onBack }: WizardStep2Props) {
  const { t } = useTranslation();

  const toggleVibe = (v: TripVibe) => {
    const next = vibes.includes(v) ? vibes.filter((x) => x !== v) : [...vibes, v];
    onChange({ vibes: next });
  };

  return (
    <div className="space-y-8">
      <div className="text-center mb-4">
        <h2 className="font-display text-2xl font-bold text-foreground">
          {t("wizard.step2Title")}
        </h2>
        <p className="text-muted-foreground font-body mt-2">
          {t("wizard.step2Subtitle")}
        </p>
      </div>

      {/* Vibes — multi-select */}
      <div>
        <p className="font-body font-medium text-foreground mb-3">{t("wizard.vibeLabel")}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {vibeOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => toggleVibe(opt.value)}
              className={`flex items-center gap-2 px-4 py-3 rounded-xl border font-body text-sm transition-all ${
                vibes.includes(opt.value)
                  ? "bg-[hsl(var(--ocean-light)/0.4)] border-[hsl(var(--ocean)/0.3)] text-foreground"
                  : "bg-card border-border hover:border-[hsl(var(--ocean)/0.2)] text-muted-foreground"
              }`}
            >
              <span className="text-lg">{opt.emoji}</span>
              {t(opt.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Pace — single select */}
      <div>
        <p className="font-body font-medium text-foreground mb-3">{t("wizard.paceLabel")}</p>
        <div className="grid grid-cols-3 gap-2">
          {paceOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onChange({ pace: opt.value })}
              className={`flex flex-col items-center gap-1 px-4 py-3 rounded-xl border font-body text-sm transition-all ${
                pace === opt.value
                  ? "bg-[hsl(var(--ocean-light)/0.4)] border-[hsl(var(--ocean)/0.3)] text-foreground"
                  : "bg-card border-border hover:border-[hsl(var(--ocean)/0.2)] text-muted-foreground"
              }`}
            >
              <span className="text-lg">{opt.emoji}</span>
              {t(opt.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Budget — single select */}
      <div>
        <p className="font-body font-medium text-foreground mb-3">{t("wizard.budgetLabel")}</p>
        <div className="grid grid-cols-3 gap-2">
          {budgetOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onChange({ budget: opt.value })}
              className={`flex flex-col items-center gap-1 px-4 py-3 rounded-xl border font-body text-sm transition-all ${
                budget === opt.value
                  ? "bg-[hsl(var(--ocean-light)/0.4)] border-[hsl(var(--ocean)/0.3)] text-foreground"
                  : "bg-card border-border hover:border-[hsl(var(--ocean)/0.2)] text-muted-foreground"
              }`}
            >
              <span className="text-lg">{opt.emoji}</span>
              {t(opt.labelKey)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1 h-12 rounded-xl font-body">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t("wizard.back")}
        </Button>
        <Button
          onClick={onNext}
          disabled={vibes.length === 0}
          className="flex-1 h-12 rounded-xl font-body text-base"
        >
          {t("wizard.generate")}
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
```

**Step 3: Create `WizardStep3.tsx` — Generating (loading state)**

```tsx
"use client";

import { Compass } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";

export default function WizardStep3() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="relative mb-8">
        <div className="h-16 w-16 rounded-2xl bg-[hsl(var(--ocean-light))] flex items-center justify-center animate-float">
          <Compass className="h-8 w-8 text-[hsl(var(--ocean))]" />
        </div>
      </div>
      <h2 className="font-display text-2xl font-bold text-foreground mb-3">
        {t("wizard.generatingTitle")}
      </h2>
      <p className="text-muted-foreground font-body max-w-sm">
        {t("wizard.generatingSubtitle")}
      </p>
      <div className="mt-8 h-1.5 w-48 bg-muted rounded-full overflow-hidden">
        <div className="h-full w-full progress-shimmer rounded-full" />
      </div>
    </div>
  );
}
```

**Step 4: Create `WizardStep4.tsx` — Preview & Confirm**

```tsx
"use client";

import { Button } from "@/components/ui/button";
import { Check, RotateCcw, MapPin, Clock } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import type { EnrichedTrip } from "@/lib/ai/types";

interface WizardStep4Props {
  trip: EnrichedTrip;
  destination: string;
  onConfirm: () => void;
  onRegenerate: () => void;
  saving: boolean;
}

export default function WizardStep4({ trip, destination, onConfirm, onRegenerate, saving }: WizardStep4Props) {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="text-center mb-4">
        <h2 className="font-display text-2xl font-bold text-foreground">
          {trip.title}
        </h2>
        <p className="text-muted-foreground font-body mt-1">
          {t("wizard.previewSubtitle", { destination })}
        </p>
      </div>

      {/* Schedule preview */}
      <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
        {trip.days.map((day, idx) => (
          <div key={idx} className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-2.5 bg-[hsl(var(--ocean-light)/0.3)] border-b border-border">
              <span className="font-body text-xs font-semibold text-[hsl(var(--ocean))]">
                {t("wizard.dayN", { n: String(idx + 1) })}
              </span>
              <span className="font-body text-sm font-medium text-foreground ml-2">{day.label}</span>
            </div>
            <div className="px-4 py-2 space-y-1.5">
              {day.activities.slice(0, 4).map((act, aidx) => (
                <div key={aidx} className="flex items-start gap-2 text-sm">
                  <Clock className="w-3 h-3 text-muted-foreground mt-0.5 shrink-0" />
                  <span className="text-muted-foreground font-body tabular-nums w-10 shrink-0">{act.time}</span>
                  <span className="font-body text-foreground">{act.title}</span>
                </div>
              ))}
              {day.activities.length > 4 && (
                <p className="text-xs text-muted-foreground font-body pl-5">
                  +{day.activities.length - 4} {t("wizard.moreActivities")}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Summary badges */}
      <div className="flex flex-wrap gap-2 justify-center">
        <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--ocean-light)/0.3)] px-3 py-1 text-xs font-body font-medium text-[hsl(var(--ocean-deep))]">
          {trip.days.length} {t("wizard.days")}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--ocean-light)/0.3)] px-3 py-1 text-xs font-body font-medium text-[hsl(var(--ocean-deep))]">
          {trip.checklist.length} {t("wizard.checklistItems")}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--ocean-light)/0.3)] px-3 py-1 text-xs font-body font-medium text-[hsl(var(--ocean-deep))]">
          {trip.costs.length} {t("wizard.costCategories")}
        </span>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="outline" onClick={onRegenerate} disabled={saving} className="flex-1 h-12 rounded-xl font-body">
          <RotateCcw className="w-4 h-4 mr-2" />
          {t("wizard.regenerate")}
        </Button>
        <Button onClick={onConfirm} disabled={saving} className="flex-1 h-12 rounded-xl font-body text-base">
          <Check className="w-4 h-4 mr-2" />
          {saving ? t("wizard.saving") : t("wizard.looksGood")}
        </Button>
      </div>
    </div>
  );
}
```

**Step 5: Verify build**

```bash
npm run build
```

---

### Task 9: Wizard container and `/trips/new` page rewrite

**Files:**
- Create: `components/trip-wizard/TripWizard.tsx`
- Modify: `app/(app)/trips/new/page.tsx`

**Step 1: Create `TripWizard.tsx` — the wizard state machine**

```tsx
"use client";

import { useState } from "react";
import { useTranslation } from "@/lib/i18n/context";
import WizardStep1 from "./WizardStep1";
import WizardStep2 from "./WizardStep2";
import WizardStep3 from "./WizardStep3";
import WizardStep4 from "./WizardStep4";
import { saveGeneratedTrip } from "@/lib/actions/trips";
import type { TripVibe, TripPace, TripBudget, EnrichedTrip } from "@/lib/ai/types";

type Step = 1 | 2 | 3 | 4;

export default function TripWizard() {
  const { locale } = useTranslation();
  const [step, setStep] = useState<Step>(1);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Step 1 state
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [travelers, setTravelers] = useState(2);

  // Step 2 state
  const [vibes, setVibes] = useState<TripVibe[]>([]);
  const [pace, setPace] = useState<TripPace>("balanced");
  const [budget, setBudget] = useState<TripBudget>("mid-range");

  // Step 4 state
  const [generatedTrip, setGeneratedTrip] = useState<EnrichedTrip | null>(null);

  const handleGenerate = async () => {
    setStep(3);
    setError(null);

    try {
      const response = await fetch("/api/trips/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destination,
          startDate,
          endDate,
          travelers,
          vibes,
          pace,
          budget,
          locale,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Generation failed");
      }

      const trip: EnrichedTrip = await response.json();
      setGeneratedTrip(trip);
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStep(2);
    }
  };

  const handleConfirm = async () => {
    if (!generatedTrip) return;
    setSaving(true);

    await saveGeneratedTrip({
      title: generatedTrip.title,
      destination,
      startDate,
      endDate,
      days: generatedTrip.days,
      checklist: generatedTrip.checklist,
      costs: generatedTrip.costs,
    });
    // redirect happens inside saveGeneratedTrip
  };

  return (
    <div className="max-w-lg mx-auto">
      {/* Step indicators */}
      <div className="flex items-center justify-center gap-2 mb-8">
        {[1, 2, 3, 4].map((s) => (
          <div
            key={s}
            className={`h-1.5 rounded-full transition-all ${
              s === step ? "w-8 bg-primary" : s < step ? "w-6 bg-primary/40" : "w-6 bg-muted"
            }`}
          />
        ))}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive font-body">
          {error}
        </div>
      )}

      {step === 1 && (
        <WizardStep1
          destination={destination}
          startDate={startDate}
          endDate={endDate}
          travelers={travelers}
          onChange={(data) => {
            if (data.destination !== undefined) setDestination(data.destination);
            if (data.startDate !== undefined) setStartDate(data.startDate);
            if (data.endDate !== undefined) setEndDate(data.endDate);
            if (data.travelers !== undefined) setTravelers(data.travelers);
          }}
          onNext={() => setStep(2)}
        />
      )}

      {step === 2 && (
        <WizardStep2
          vibes={vibes}
          pace={pace}
          budget={budget}
          onChange={(data) => {
            if (data.vibes !== undefined) setVibes(data.vibes);
            if (data.pace !== undefined) setPace(data.pace);
            if (data.budget !== undefined) setBudget(data.budget);
          }}
          onNext={handleGenerate}
          onBack={() => setStep(1)}
        />
      )}

      {step === 3 && <WizardStep3 />}

      {step === 4 && generatedTrip && (
        <WizardStep4
          trip={generatedTrip}
          destination={destination}
          onConfirm={handleConfirm}
          onRegenerate={handleGenerate}
          saving={saving}
        />
      )}
    </div>
  );
}
```

**Step 2: Rewrite `app/(app)/trips/new/page.tsx`**

The page now shows the wizard for Pro users and the simple form for Free users.

```tsx
import DashboardHeader from "@/components/DashboardHeader";
import TripWizard from "@/components/trip-wizard/TripWizard";
import { createTrip } from "@/lib/actions/trips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getUserLocale } from "@/lib/i18n/get-user-locale";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export default async function NewTripPage() {
  const locale = await getUserLocale();
  const dict = await getDictionary(locale);
  const t = (key: string) => (dict as Record<string, string>)[key] ?? key;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user!.id)
    .single();

  const isPro = profile?.plan === "pro";

  return (
    <div className="min-h-screen bg-sand-light grain-overlay">
      <DashboardHeader />
      <main className="relative z-10 px-4 py-10">
        {isPro ? (
          <TripWizard />
        ) : (
          <div className="max-w-lg mx-auto">
            <h1 className="text-3xl font-display font-bold text-foreground mb-8">
              {t("newTrip.heading")}
            </h1>
            <form action={createTrip} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title" className="font-body">{t("newTrip.titleLabel")}</Label>
                <Input id="title" name="title" placeholder={t("newTrip.titlePlaceholder")} required className="font-body" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="destination" className="font-body">{t("newTrip.destinationLabel")}</Label>
                <Input id="destination" name="destination" placeholder={t("newTrip.destinationPlaceholder")} className="font-body" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_date" className="font-body">{t("newTrip.startDateLabel")}</Label>
                  <Input id="start_date" name="start_date" type="date" className="font-body" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_date" className="font-body">{t("newTrip.endDateLabel")}</Label>
                  <Input id="end_date" name="end_date" type="date" className="font-body" />
                </div>
              </div>
              <Button type="submit" className="w-full font-body">
                {t("newTrip.submit")}
              </Button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
```

**Step 3: Verify build**

```bash
npm run build
```

---

### Task 10: Add wizard translation keys

**Files:**
- Modify: `lib/i18n/locales/en.json`
- Modify: `lib/i18n/locales/pt-BR.json`

**Step 1: Add all wizard keys to `en.json`**

Add these keys:

```json
{
  "wizard.step1Title": "Where are you going?",
  "wizard.step1Subtitle": "Tell us about your destination and dates.",
  "wizard.destination": "Destination",
  "wizard.destinationPlaceholder": "e.g. Florianópolis, Brazil",
  "wizard.startDate": "Start date",
  "wizard.endDate": "End date",
  "wizard.travelers": "Travelers",
  "wizard.next": "Next",
  "wizard.back": "Back",
  "wizard.generate": "Generate trip",
  "wizard.step2Title": "What's your vibe?",
  "wizard.step2Subtitle": "Help us tailor your perfect trip.",
  "wizard.vibeLabel": "What kind of trip?",
  "wizard.vibeAdventure": "Adventure",
  "wizard.vibeRelaxation": "Relaxation",
  "wizard.vibeCulture": "Culture",
  "wizard.vibeFoodie": "Foodie",
  "wizard.vibeNightlife": "Nightlife",
  "wizard.vibeFamily": "Family",
  "wizard.paceLabel": "Trip pace",
  "wizard.pacePacked": "Packed",
  "wizard.paceBalanced": "Balanced",
  "wizard.paceChill": "Chill",
  "wizard.budgetLabel": "Budget",
  "wizard.budgetBudget": "Budget",
  "wizard.budgetMidRange": "Mid-range",
  "wizard.budgetLuxury": "Luxury",
  "wizard.generatingTitle": "Creating your trip...",
  "wizard.generatingSubtitle": "Our AI is crafting a personalized itinerary just for you. This usually takes 10-20 seconds.",
  "wizard.previewSubtitle": "Your trip to {destination} is ready!",
  "wizard.dayN": "Day {n}",
  "wizard.moreActivities": "more activities",
  "wizard.days": "days",
  "wizard.checklistItems": "checklist items",
  "wizard.costCategories": "cost categories",
  "wizard.regenerate": "Regenerate",
  "wizard.looksGood": "Looks good!",
  "wizard.saving": "Saving..."
}
```

**Step 2: Add Portuguese versions to `pt-BR.json`**

```json
{
  "wizard.step1Title": "Para onde você vai?",
  "wizard.step1Subtitle": "Conte-nos sobre seu destino e datas.",
  "wizard.destination": "Destino",
  "wizard.destinationPlaceholder": "ex: Florianópolis, Brasil",
  "wizard.startDate": "Data de início",
  "wizard.endDate": "Data de término",
  "wizard.travelers": "Viajantes",
  "wizard.next": "Próximo",
  "wizard.back": "Voltar",
  "wizard.generate": "Gerar viagem",
  "wizard.step2Title": "Qual é o seu estilo?",
  "wizard.step2Subtitle": "Nos ajude a criar a viagem perfeita para você.",
  "wizard.vibeLabel": "Que tipo de viagem?",
  "wizard.vibeAdventure": "Aventura",
  "wizard.vibeRelaxation": "Relaxamento",
  "wizard.vibeCulture": "Cultura",
  "wizard.vibeFoodie": "Gastronomia",
  "wizard.vibeNightlife": "Vida noturna",
  "wizard.vibeFamily": "Família",
  "wizard.paceLabel": "Ritmo da viagem",
  "wizard.pacePacked": "Intenso",
  "wizard.paceBalanced": "Equilibrado",
  "wizard.paceChill": "Tranquilo",
  "wizard.budgetLabel": "Orçamento",
  "wizard.budgetBudget": "Econômico",
  "wizard.budgetMidRange": "Intermediário",
  "wizard.budgetLuxury": "Luxo",
  "wizard.generatingTitle": "Criando sua viagem...",
  "wizard.generatingSubtitle": "Nossa IA está montando um roteiro personalizado para você. Isso geralmente leva 10-20 segundos.",
  "wizard.previewSubtitle": "Sua viagem para {destination} está pronta!",
  "wizard.dayN": "Dia {n}",
  "wizard.moreActivities": "mais atividades",
  "wizard.days": "dias",
  "wizard.checklistItems": "itens de checklist",
  "wizard.costCategories": "categorias de custo",
  "wizard.regenerate": "Gerar novamente",
  "wizard.looksGood": "Ficou ótimo!",
  "wizard.saving": "Salvando..."
}
```

**Step 3: Verify build**

```bash
npm run build
```

---

### Task 11: Update Maps link logic to use `place_id`

**Files:**
- Modify: `components/trip-view/ScheduleSectionView.tsx`
- Modify: `components/trip-editor/ScheduleEditor.tsx`
- Modify: `components/ScheduleSection.tsx` (static Floripa trip — no change needed, uses `mapsQuery`)

**Step 1: Create a helper for building Maps URLs**

Add to `lib/utils.ts`:

```ts
export function buildMapsUrl(placeId: string | null, mapsQuery: string): string {
  if (placeId) {
    return `https://www.google.com/maps/place/?q=place_id:${placeId}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;
}
```

**Step 2: Update view and editor components to use the helper**

Replace the hardcoded `https://www.google.com/maps/search/?api=1&query=...` pattern with `buildMapsUrl(act.place_id, act.maps_query)` in the ScheduleSectionView and ScheduleEditor.

**Step 3: Verify build**

```bash
npm run build
```

---

### Task 12: Final verification

**Step 1: Full build**

```bash
npm run build
```

Verify all routes compile including the new `/api/trips/generate` route.

**Step 2: Check route list**

Expected new routes:
- `ƒ /api/trips/generate` (dynamic — route handler)

All existing routes should remain unchanged.

**Step 3: Check for missing files**

Verify all new files exist:
- `lib/ai/types.ts`
- `lib/ai/generate-trip.ts`
- `lib/ai/places.ts`
- `app/api/trips/generate/route.ts`
- `components/trip-wizard/WizardStep1.tsx`
- `components/trip-wizard/WizardStep2.tsx`
- `components/trip-wizard/WizardStep3.tsx`
- `components/trip-wizard/WizardStep4.tsx`
- `components/trip-wizard/TripWizard.tsx`
- `supabase/migrations/003_add_activity_place_id.sql`
