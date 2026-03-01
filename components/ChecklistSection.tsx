"use client";

import { Check, Luggage } from "lucide-react";
import { useLocalStorage } from "@/hooks/use-local-storage";

const initialItems = [
  { id: "casaco", label: "Casaco pesado", emoji: "🧥" },
  { id: "moletom", label: "Moletom", emoji: "👕" },
  { id: "jaqueta", label: "Jaqueta corta-vento", emoji: "🧤" },
  { id: "tenis", label: "Tênis confortável", emoji: "👟" },
  { id: "meias", label: "Meias grossas", emoji: "🧦" },
  { id: "protetor", label: "Protetor solar", emoji: "🧴" },
  { id: "oculos", label: "Óculos escuros", emoji: "🕶️" },
  { id: "cachecol", label: "Cachecol ou gorro", emoji: "🧣" },
  { id: "documento", label: "Documento de identidade", emoji: "🪪" },
];

const ChecklistSection = () => {
  const [checkedArray, setCheckedArray] = useLocalStorage<string[]>(
    "checklist_home",
    []
  );
  const checked = new Set(checkedArray);

  const toggle = (id: string) => {
    setCheckedArray((prev) => {
      const set = new Set(prev);
      set.has(id) ? set.delete(id) : set.add(id);
      return Array.from(set);
    });
  };

  const progress = Math.round((checked.size / initialItems.length) * 100);
  const allDone = checked.size === initialItems.length;

  return (
    <section className="py-20 md:py-28 bg-background">
      <div className="max-w-2xl mx-auto px-4">
        <div className="flex items-center justify-center gap-3 mb-3">
          <Luggage className="w-7 h-7 text-[hsl(var(--ocean)/0.5)]" />
          <h2 className="text-3xl md:text-5xl font-display font-bold text-foreground text-center">
            Checklist
          </h2>
        </div>
        <p className="text-center text-muted-foreground font-body mb-4 max-w-md mx-auto">
          Inverno em Floripa – não esqueça o essencial.
        </p>

        {/* Progress bar */}
        <div className="max-w-xs mx-auto mb-12">
          <div className="flex justify-between text-xs text-muted-foreground font-body mb-2">
            <span>
              {checked.size} de {initialItems.length} na mala
            </span>
            <span className={`font-semibold transition-colors ${allDone ? "text-emerald-500" : ""}`}>
              {progress}%
            </span>
          </div>
          <div className="h-2.5 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                allDone ? "bg-emerald-500" : "progress-shimmer"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {initialItems.map((item) => {
            const isChecked = checked.has(item.id);
            return (
              <button
                key={item.id}
                onClick={() => toggle(item.id)}
                className={`group flex items-center gap-3.5 px-5 py-4 rounded-xl border text-left font-body transition-all duration-200 ${
                  isChecked
                    ? "bg-[hsl(var(--ocean-light)/0.4)] border-[hsl(var(--ocean)/0.25)] shadow-sm"
                    : "bg-card border-border hover:border-[hsl(var(--ocean)/0.2)] hover:shadow-sm hover:bg-[hsl(var(--ocean-light)/0.1)]"
                }`}
              >
                {/* Checkbox */}
                <div
                  className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all duration-200 ${
                    isChecked
                      ? "bg-[hsl(var(--ocean))] border-[hsl(var(--ocean))] scale-100"
                      : "border-muted-foreground/25 group-hover:border-[hsl(var(--ocean)/0.4)]"
                  }`}
                >
                  {isChecked && (
                    <Check className="w-3.5 h-3.5 text-white check-animate" />
                  )}
                </div>

                {/* Emoji */}
                <span className={`text-lg transition-transform duration-200 ${isChecked ? "scale-110" : "group-hover:scale-105"}`}>
                  {item.emoji}
                </span>

                {/* Label */}
                <span
                  className={`font-medium transition-all duration-200 ${
                    isChecked
                      ? "line-through text-muted-foreground/60"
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
};

export default ChecklistSection;
