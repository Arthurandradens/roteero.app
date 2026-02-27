"use client";

import { Button } from "@/components/ui/button";
import { Check, RotateCcw, Clock } from "lucide-react";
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
