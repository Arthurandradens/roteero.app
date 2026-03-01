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
  photo_name: string | null;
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
