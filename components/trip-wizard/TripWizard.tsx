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
