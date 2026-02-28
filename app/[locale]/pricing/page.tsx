import Link from "next/link";
import { MapPin, Check, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";

function FeatureRow({ included, children }: { included: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 py-1">
      {included ? (
        <div className="mt-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[hsl(var(--palm)/0.1)] shrink-0">
          <Check className="h-2.5 w-2.5 text-[hsl(var(--palm))]" />
        </div>
      ) : (
        <X className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/30" />
      )}
      <span className={`text-sm font-body ${included ? "text-foreground" : "text-muted-foreground/60"}`}>
        {children}
      </span>
    </li>
  );
}

const DISPLAY_FEATURES = [
  { key: "max_trips", i18nKey: "pricing.featureUnlimitedTrips", freeI18nKey: "pricing.featureLimitedTrips" },
  { key: "ai_generation", i18nKey: "pricing.featureAiGeneration" },
  { key: "collaboration", i18nKey: "pricing.featureCollaborate" },
  { key: "cost_splitting", i18nKey: "pricing.featureSplitCosts" },
  { key: "themes", i18nKey: "pricing.featureThemes" },
  { key: "export", i18nKey: "pricing.featureExport" },
];

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = await getDictionary(locale as Locale);
  const t = (key: string) => (dict as Record<string, string>)[key] ?? key;

  const supabase = await createClient();
  const { data: plans } = await supabase
    .from("plans")
    .select("*, plan_prices(*), plan_features(*)")
    .eq("is_active", true)
    .order("sort_order");

  const freePlan = plans?.find((p) => p.name === "free");
  const proPlan = plans?.find((p) => p.name === "pro");

  const getFeatureValue = (plan: typeof freePlan, key: string) =>
    plan?.plan_features?.find((f: { feature_key: string }) => f.feature_key === key)?.value;

  const monthlyPrice = proPlan?.plan_prices?.find(
    (p: { interval: string; is_active: boolean }) => p.interval === "month" && p.is_active
  );

  return (
    <div className="min-h-screen bg-[hsl(var(--sand-light))] grain-overlay">
      <header className="relative z-10 border-b border-border/50 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href={`/${locale}`} className="flex items-center gap-2 transition-opacity hover:opacity-80">
            <MapPin className="h-5 w-5 text-[hsl(var(--coral))]" />
            <span className="font-display text-xl font-bold text-[hsl(var(--ocean-deep))]">roteero</span>
          </Link>
          <div className="flex items-center gap-4">
            <Button asChild variant="ghost" size="sm" className="font-body text-sm">
              <Link href={`/${locale}/login`}>{t("nav.signIn")}</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-6 py-20">
        <div className="mb-14 text-center">
          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            {t("pricing.heading")}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground font-body">
            {t("pricing.subheading")}
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 max-w-3xl mx-auto">
          {/* Free Tier */}
          <div className="flex flex-col rounded-2xl border border-border bg-card p-8 transition-shadow hover:shadow-md">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground font-body">
                {freePlan?.display_name ?? t("pricing.freeTier")}
              </p>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="font-display text-4xl font-bold text-foreground">{t("pricing.freePrice")}</span>
                <span className="text-sm font-body text-muted-foreground">{t("pricing.perMonth")}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground font-body">
                {freePlan?.description ?? t("pricing.freeDescription")}
              </p>
            </div>

            <ul className="flex-1 space-y-1 mb-8">
              <FeatureRow included>{t("pricing.featureSections")}</FeatureRow>
              <FeatureRow included>{t("pricing.featureShareLink")}</FeatureRow>
              {DISPLAY_FEATURES.map((feat) => {
                const val = getFeatureValue(freePlan, feat.key);
                const included = val === "true" || val === "unlimited";
                return (
                  <FeatureRow key={feat.key} included={included}>
                    {included ? t(feat.i18nKey) : t(feat.freeI18nKey ?? feat.i18nKey)}
                  </FeatureRow>
                );
              })}
            </ul>

            <Button asChild size="lg" className="w-full rounded-xl font-body">
              <Link href={`/${locale}/login`}>{t("pricing.getStarted")}</Link>
            </Button>
          </div>

          {/* Pro Tier */}
          <div className="relative flex flex-col rounded-2xl border-2 border-[hsl(var(--ocean)/0.3)] bg-card p-8 shadow-lg shadow-[hsl(var(--ocean)/0.06)]">
            <div className="absolute -top-3.5 left-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[hsl(var(--coral))] to-[hsl(15_90%_50%)] px-3.5 py-1 text-xs font-semibold text-white shadow-sm">
                <Sparkles className="h-3 w-3" />
                {t("pricing.comingSoon")}
              </span>
            </div>

            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-[hsl(var(--ocean))] font-body">
                {proPlan?.display_name ?? t("pricing.proTier")}
              </p>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="font-display text-4xl font-bold text-foreground">
                  {monthlyPrice ? `R$${(monthlyPrice.amount / 100).toFixed(2).replace(".", ",")}` : t("pricing.proPrice")}
                </span>
                <span className="text-sm font-body text-muted-foreground">{t("pricing.perMonth")}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground font-body">
                {proPlan?.description ?? t("pricing.proDescription")}
              </p>
            </div>

            <ul className="flex-1 space-y-1 mb-8">
              <FeatureRow included>{t("pricing.featureEverythingFree")}</FeatureRow>
              {DISPLAY_FEATURES.map((feat) => {
                const val = getFeatureValue(proPlan, feat.key);
                const included = val === "true" || val === "unlimited";
                return included ? (
                  <FeatureRow key={feat.key} included>
                    {t(feat.i18nKey)}
                  </FeatureRow>
                ) : null;
              })}
            </ul>

            <Button size="lg" variant="outline" disabled className="w-full rounded-xl font-body">
              {t("pricing.comingSoon")}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
