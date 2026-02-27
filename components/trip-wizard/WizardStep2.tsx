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
  { value: "adventure", emoji: "\u{1F3D4}\u{FE0F}", labelKey: "wizard.vibeAdventure" },
  { value: "relaxation", emoji: "\u{1F3D6}\u{FE0F}", labelKey: "wizard.vibeRelaxation" },
  { value: "culture", emoji: "\u{1F3DB}\u{FE0F}", labelKey: "wizard.vibeCulture" },
  { value: "foodie", emoji: "\u{1F37D}\u{FE0F}", labelKey: "wizard.vibeFoodie" },
  { value: "nightlife", emoji: "\u{1F3B6}", labelKey: "wizard.vibeNightlife" },
  { value: "family", emoji: "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}", labelKey: "wizard.vibeFamily" },
];

const paceOptions: { value: TripPace; emoji: string; labelKey: string }[] = [
  { value: "packed", emoji: "\u26A1", labelKey: "wizard.pacePacked" },
  { value: "balanced", emoji: "\u2696\u{FE0F}", labelKey: "wizard.paceBalanced" },
  { value: "chill", emoji: "\u{1F334}", labelKey: "wizard.paceChill" },
];

const budgetOptions: { value: TripBudget; emoji: string; labelKey: string }[] = [
  { value: "budget", emoji: "\u{1F4B0}", labelKey: "wizard.budgetBudget" },
  { value: "mid-range", emoji: "\u{1F4B3}", labelKey: "wizard.budgetMidRange" },
  { value: "luxury", emoji: "\u{1F48E}", labelKey: "wizard.budgetLuxury" },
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
