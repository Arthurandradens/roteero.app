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
