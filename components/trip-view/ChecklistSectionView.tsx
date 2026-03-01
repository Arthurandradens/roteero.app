"use client";

import { Check } from "lucide-react";
import type { ChecklistItem } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";
import { useLocalStorage } from "@/hooks/use-local-storage";

interface ChecklistSectionViewProps {
  items: ChecklistItem[];
}

export default function ChecklistSectionView({ items }: ChecklistSectionViewProps) {
  const { t } = useTranslation();
  const tripId = items[0]?.trip_id ?? "unknown";
  const [checkedArray, setCheckedArray] = useLocalStorage<string[]>(
    `checklist_${tripId}`,
    []
  );
  const checked = new Set(checkedArray);

  if (items.length === 0) return null;

  const toggle = (id: string) => {
    setCheckedArray((prev) => {
      const set = new Set(prev);
      set.has(id) ? set.delete(id) : set.add(id);
      return Array.from(set);
    });
  };

  const progress = Math.round((checked.size / items.length) * 100);

  return (
    <section className="py-20 md:py-28 bg-background">
      <div className="max-w-2xl mx-auto px-4">
        <h2 className="text-3xl md:text-5xl font-display font-bold text-foreground text-center mb-3">
          {t("tripView.checklist")}
        </h2>
        <p className="text-center text-muted-foreground font-body mb-4 max-w-md mx-auto">
          {t("tripView.checklistSubtitle")}
        </p>

        {/* Progress bar */}
        <div className="max-w-xs mx-auto mb-12">
          <div className="flex justify-between text-xs text-muted-foreground font-body mb-1.5">
            <span>
              {t("tripView.checklistProgress", {
                checked: String(checked.size),
                total: String(items.length),
              })}
            </span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((item) => {
            const isChecked = checked.has(item.id);
            return (
              <button
                key={item.id}
                onClick={() => toggle(item.id)}
                className={`flex items-center gap-3 px-5 py-4 rounded-xl border text-left font-body transition-all ${
                  isChecked
                    ? "bg-ocean-light/40 border-primary/30 shadow-sm"
                    : "bg-card border-border hover:border-primary/20 hover:shadow-sm"
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
                    isChecked
                      ? "bg-primary border-primary"
                      : "border-muted-foreground/30"
                  }`}
                >
                  {isChecked && (
                    <Check className="w-4 h-4 text-primary-foreground" />
                  )}
                </div>
                <span className="text-lg">{item.emoji}</span>
                <span
                  className={`font-medium ${
                    isChecked
                      ? "line-through text-muted-foreground"
                      : "text-foreground"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
