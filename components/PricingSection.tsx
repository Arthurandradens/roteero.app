"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PricingProps {
  locale: string;
  t: Record<string, string>;
}

export function PricingSection({ locale, t }: PricingProps) {
  const [annual, setAnnual] = useState(false);
  const isBrl = locale === "pt-BR";

  const plans = [
    {
      name: t["pricing.discoverTier"],
      price: t["pricing.discoverPrice"],
      period: "",
      description: t["pricing.discoverDescription"],
      cta: t["pricing.discoverCta"],
      features: [
        t["pricing.discoverFeature1"],
        t["pricing.discoverFeature2"],
        t["pricing.discoverFeature3"],
        t["pricing.discoverFeature4"],
      ],
      accent: "ocean" as const,
      popular: false,
    },
    {
      name: t["pricing.explorerTier"],
      price: annual
        ? (isBrl ? t["pricing.explorerAnnualBrl"] : t["pricing.explorerAnnualUsd"])
        : (isBrl ? t["pricing.explorerMonthlyBrl"] : t["pricing.explorerMonthlyUsd"]),
      period: t["pricing.perMonthShort"],
      billedNote: annual ? t["pricing.billedAnnually"] : undefined,
      description: t["pricing.explorerDescription"],
      cta: t["pricing.explorerCta"],
      badge: t["pricing.explorerBadge"],
      features: [
        t["pricing.explorerFeature1"],
        t["pricing.explorerFeature2"],
        t["pricing.explorerFeature3"],
        t["pricing.explorerFeature4"],
        t["pricing.explorerFeature5"],
      ],
      accent: "coral" as const,
      popular: true,
    },
    {
      name: t["pricing.nomadTier"],
      price: annual
        ? (isBrl ? t["pricing.nomadAnnualBrl"] : t["pricing.nomadAnnualUsd"])
        : (isBrl ? t["pricing.nomadMonthlyBrl"] : t["pricing.nomadMonthlyUsd"]),
      period: t["pricing.perMonthShort"],
      billedNote: annual ? t["pricing.billedAnnually"] : undefined,
      description: t["pricing.nomadDescription"],
      cta: t["pricing.nomadCta"],
      features: [
        t["pricing.nomadFeature1"],
        t["pricing.nomadFeature2"],
        t["pricing.nomadFeature3"],
        t["pricing.nomadFeature4"],
      ],
      accent: "palm" as const,
      popular: false,
    },
  ];

  return (
    <section id="pricing" className="relative mx-auto max-w-6xl px-6 py-24">
      {/* Header */}
      <div className="text-center">
        <h2 className="font-display text-3xl font-bold tracking-tight text-[hsl(var(--ocean-deep))] sm:text-4xl">
          {t["pricing.sectionHeading"]}
        </h2>
        <p className="mx-auto mt-4 max-w-xl font-body text-muted-foreground">
          {t["pricing.sectionSubheading"]}
        </p>
      </div>

      {/* Monthly / Annual toggle */}
      <div className="mt-10 flex items-center justify-center gap-3">
        <span className={`font-body text-sm font-medium ${!annual ? "text-foreground" : "text-muted-foreground"}`}>
          {t["pricing.monthly"]}
        </span>
        <button
          onClick={() => setAnnual(!annual)}
          className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
            annual ? "bg-[hsl(var(--ocean))]" : "bg-[hsl(var(--border))]"
          }`}
          aria-label="Toggle annual billing"
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
              annual ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
        <span className={`font-body text-sm font-medium ${annual ? "text-foreground" : "text-muted-foreground"}`}>
          {t["pricing.annual"]}
        </span>
        {annual && (
          <span className="rounded-full bg-[hsl(var(--palm)/0.1)] px-2.5 py-0.5 font-body text-xs font-semibold text-[hsl(var(--palm))]">
            {t["pricing.save20"]}
          </span>
        )}
      </div>

      {/* Pricing cards */}
      <div className="mt-12 grid gap-6 sm:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`relative flex flex-col rounded-2xl border bg-card p-8 transition-all duration-300 hover:shadow-lg ${
              plan.popular
                ? "border-2 border-[hsl(var(--ocean)/0.3)] shadow-lg shadow-[hsl(var(--ocean)/0.06)]"
                : "border-border"
            }`}
          >
            {plan.badge && (
              <div className="absolute -top-3.5 left-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[hsl(var(--ocean))] to-[hsl(var(--ocean-deep))] px-3.5 py-1 text-xs font-semibold text-white shadow-sm">
                  <Sparkles className="h-3 w-3" />
                  {plan.badge}
                </span>
              </div>
            )}

            <div className="mb-6">
              <p className="font-body text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {plan.name}
              </p>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="font-display text-4xl font-bold text-foreground">{plan.price}</span>
                {plan.period && (
                  <span className="font-body text-sm text-muted-foreground">{plan.period}</span>
                )}
              </div>
              {plan.billedNote && (
                <p className="mt-1 font-body text-xs text-muted-foreground">{plan.billedNote}</p>
              )}
              <p className="mt-2 font-body text-sm text-muted-foreground">{plan.description}</p>
            </div>

            <ul className="mb-8 flex-1 space-y-2.5">
              {plan.features.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--palm)/0.1)]">
                    <Check className="h-2.5 w-2.5 text-[hsl(var(--palm))]" />
                  </div>
                  <span className="font-body text-sm text-foreground">{feat}</span>
                </li>
              ))}
            </ul>

            <Button
              asChild
              size="lg"
              variant={plan.popular ? "default" : "outline"}
              className="w-full rounded-xl font-body"
            >
              <Link href={`/${locale}/login`}>{plan.cta}</Link>
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}
