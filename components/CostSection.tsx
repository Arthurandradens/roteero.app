import { DollarSign } from "lucide-react";

const costs = [
  { item: "Transporte (combustível + pedágios)", amount: "R$ 250", emoji: "🚗" },
  { item: "Hospedagem na Serra (1 noite)", amount: "R$ 180", emoji: "🏔️" },
  { item: "Alimentação (R$ 120/dia × 7 dias)", amount: "R$ 840", emoji: "🍽️" },
  { item: "Parque Unipraias", amount: "R$ 70", emoji: "🚡" },
  { item: "FG Big Wheel", amount: "R$ 60", emoji: "🎡" },
  { item: "Entradas e estacionamentos na Serra", amount: "R$ 40", emoji: "🎟️" },
  { item: "Extras / imprevistos", amount: "R$ 150", emoji: "💰" },
];

const totalPerPerson = "R$ 1.590 – R$ 1.700";

const CostSection = () => (
  <section className="py-20 md:py-28 bg-sand-light grain-overlay">
    <div className="relative z-10 max-w-2xl mx-auto px-4">
      <h2 className="text-3xl md:text-5xl font-display font-bold text-foreground text-center mb-3">
        Estimativa de Custos
      </h2>
      <p className="text-center text-muted-foreground font-body mb-12 max-w-md mx-auto">
        Valores estimados por pessoa. Dividir justo, viajar feliz.
      </p>

      <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="divide-y divide-border/60">
          {costs.map((c, i) => (
            <div
              key={c.item}
              className="group flex items-center justify-between px-6 py-4 transition-colors hover:bg-[hsl(var(--ocean-light)/0.15)]"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 text-lg transition-transform duration-200 group-hover:scale-110">
                  {c.emoji}
                </span>
                <span className="font-body font-medium text-foreground">{c.item}</span>
              </div>
              <span className="font-body font-semibold tabular-nums text-foreground shrink-0 ml-4">
                {c.amount}
              </span>
            </div>
          ))}
        </div>

        {/* Total row */}
        <div className="flex items-center justify-between px-6 py-5 bg-gradient-to-r from-[hsl(var(--ocean-light)/0.5)] to-[hsl(var(--ocean-light)/0.2)] border-t border-[hsl(var(--ocean)/0.15)]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(var(--ocean)/0.1)]">
              <DollarSign className="w-4 h-4 text-[hsl(var(--ocean))]" />
            </div>
            <span className="font-display font-bold text-lg text-foreground">Total por pessoa</span>
          </div>
          <span className="font-display font-bold text-xl text-[hsl(var(--ocean))]">{totalPerPerson}</span>
        </div>
      </div>

      {/* Footnote */}
      <p className="text-center text-xs text-muted-foreground/60 font-body mt-4">
        * Valores aproximados, sujeitos a alteração.
      </p>
    </div>
  </section>
);

export default CostSection;
