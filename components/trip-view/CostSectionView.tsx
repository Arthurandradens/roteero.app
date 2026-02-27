import { DollarSign } from "lucide-react";
import type { CostItem } from "@/lib/types/database";

interface CostSectionViewProps {
  items: CostItem[];
  labels: {
    heading: string;
    subtitle: string;
    perPerson: string;
    total: string;
  };
  locale: string;
}

function formatAmount(amount: number, currency: string, locale: string): string {
  const numLocale = locale === "pt-BR" ? "pt-BR" : "en-US";
  try {
    return new Intl.NumberFormat(numLocale, {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export default function CostSectionView({ items, labels, locale }: CostSectionViewProps) {
  if (items.length === 0) return null;

  const currency = items[0]?.currency ?? "USD";
  const total = items.reduce((sum, c) => sum + c.amount, 0);

  return (
    <section className="py-20 md:py-28 bg-sand-light">
      <div className="max-w-2xl mx-auto px-4">
        <h2 className="text-3xl md:text-5xl font-display font-bold text-foreground text-center mb-3">
          {labels.heading}
        </h2>
        <p className="text-center text-muted-foreground font-body mb-12 max-w-md mx-auto">
          {labels.subtitle}
        </p>

        <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
          <div className="divide-y divide-border">
            {items.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between px-6 py-4"
              >
                <div className="flex items-center gap-3">
                  <span className="font-body font-medium text-foreground">
                    {c.label}
                  </span>
                  {c.per_person && (
                    <span className="text-xs text-muted-foreground font-body">
                      {labels.perPerson}
                    </span>
                  )}
                </div>
                <span className="font-body font-semibold text-foreground">
                  {formatAmount(c.amount, c.currency, locale)}
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between px-6 py-5 bg-ocean-light/40 border-t border-border">
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" />
              <span className="font-display font-bold text-lg text-foreground">
                {labels.total}
              </span>
            </div>
            <span className="font-display font-bold text-xl text-primary">
              {formatAmount(total, currency, locale)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
