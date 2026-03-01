"use client";

import { useState } from "react";
import { useTranslation } from "@/lib/i18n/context";
import { useLocalStorage } from "@/hooks/use-local-storage";
import WizardStep1 from "./WizardStep1";
import WizardStep2 from "./WizardStep2";
import WizardStep3 from "./WizardStep3";
import WizardStep4 from "./WizardStep4";
import { saveGeneratedTrip } from "@/lib/actions/trips";
import type { TripVibe, TripPace, TripBudget, EnrichedTrip } from "@/lib/ai/types";

type Step = 1 | 2 | 3 | 4;

const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

interface WizardDraft {
  step: Step;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  vibes: TripVibe[];
  pace: TripPace;
  budget: TripBudget;
}

export default function TripWizard() {
  const { locale } = useTranslation();

  const [draft, setDraft, clearDraft] = useLocalStorage<WizardDraft>(
    "wizard_draft",
    {
      step: 1,
      destination: "",
      startDate: "",
      endDate: "",
      travelers: 2,
      vibes: [],
      pace: "balanced",
      budget: "mid-range",
    },
    { expiry: TWENTY_FOUR_HOURS }
  );

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [generatedTrip, setGeneratedTrip] = useState<EnrichedTrip | null>(null);

  const { destination, startDate, endDate, travelers, vibes, pace, budget } = draft;
  // Don't restore into step 3 (loading) or 4 (preview) — no generatedTrip data
  const step = draft.step >= 3 && !generatedTrip ? (2 as Step) : draft.step;

  const updateDraft = (updates: Partial<WizardDraft>) => {
    setDraft((prev) => ({ ...prev, ...updates }));
  };

  const handleGenerate = async () => {
    updateDraft({ step: 3 });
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
      updateDraft({ step: 4 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      updateDraft({ step: 2 });
    }
  };

  const handleConfirm = async () => {
    if (!generatedTrip) return;
    setSaving(true);

    clearDraft();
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
          onChange={(data) => updateDraft(data)}
          onNext={() => updateDraft({ step: 2 })}
        />
      )}

      {step === 2 && (
        <WizardStep2
          vibes={vibes}
          pace={pace}
          budget={budget}
          onChange={(data) => updateDraft(data)}
          onNext={handleGenerate}
          onBack={() => updateDraft({ step: 1 })}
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
