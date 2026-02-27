import OpenAI from "openai";
import { generatedTripSchema, type GenerateTripInput, type GeneratedTrip } from "./types";

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
}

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
  const response = await getOpenAI().chat.completions.create({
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
