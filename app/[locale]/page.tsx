import Link from "next/link";
import {
  MapPin,
  CalendarDays,
  Wallet,
  Share2,
  ArrowRight,
  Compass,
  Globe,
  Check,
  Sparkles,
  Users,
  Map,
  Smartphone,
  Copy,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PricingSection } from "@/components/PricingSection";
import { ScrollReveal } from "@/components/ScrollReveal";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

const accentColors = {
  ocean: {
    bg: "bg-[hsl(var(--ocean-light))]",
    text: "text-[hsl(var(--ocean))]",
    border: "border-[hsl(var(--ocean)/0.2)]",
  },
  coral: {
    bg: "bg-[hsl(15_80%_95%)]",
    text: "text-[hsl(var(--coral))]",
    border: "border-[hsl(var(--coral)/0.2)]",
  },
  palm: {
    bg: "bg-[hsl(150_40%_94%)]",
    text: "text-[hsl(var(--palm))]",
    border: "border-[hsl(var(--palm)/0.2)]",
  },
};

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = await getDictionary(locale as Locale);
  const t = (key: string) => (dict as Record<string, string>)[key] ?? key;

  const mockupItems = [
    { day: t("home.mockupDay1"), title: t("home.mockupDay1Title"), time: "09:50" },
    { day: t("home.mockupDay2"), title: t("home.mockupDay2Title"), time: "06:00" },
    { day: t("home.mockupDay3"), title: t("home.mockupDay3Title"), time: "09:00" },
  ];

  const pricingKeys = [
    "pricing.sectionHeading", "pricing.sectionSubheading", "pricing.monthly", "pricing.annual", "pricing.save20",
    "pricing.discoverTier", "pricing.discoverPrice", "pricing.discoverDescription", "pricing.discoverCta",
    "pricing.discoverFeature1", "pricing.discoverFeature2", "pricing.discoverFeature3", "pricing.discoverFeature4",
    "pricing.explorerTier", "pricing.explorerMonthlyUsd", "pricing.explorerAnnualUsd", "pricing.explorerMonthlyBrl",
    "pricing.explorerAnnualBrl", "pricing.explorerDescription", "pricing.explorerCta", "pricing.explorerBadge",
    "pricing.explorerFeature1", "pricing.explorerFeature2", "pricing.explorerFeature3", "pricing.explorerFeature4",
    "pricing.explorerFeature5", "pricing.nomadTier", "pricing.nomadMonthlyUsd", "pricing.nomadAnnualUsd",
    "pricing.nomadMonthlyBrl", "pricing.nomadAnnualBrl", "pricing.nomadDescription", "pricing.nomadCta",
    "pricing.nomadFeature1", "pricing.nomadFeature2", "pricing.nomadFeature3", "pricing.nomadFeature4",
    "pricing.perMonthShort", "pricing.billedAnnually",
  ];
  const pricingStrings: Record<string, string> = {};
  for (const key of pricingKeys) {
    pricingStrings[key] = t(key);
  }

  return (
    <main className="min-h-screen bg-[hsl(var(--sand-light))] grain-overlay overflow-hidden">
      {/* Navigation */}
      <nav className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <MapPin className="h-6 w-6 text-[hsl(var(--coral))]" />
          <span className="font-display text-xl font-bold tracking-tight text-[hsl(var(--ocean-deep))]">
            roteero
          </span>
        </div>
        <div className="flex items-center gap-6">
          <a
            href="#pricing"
            className="hidden font-body text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:block"
          >
            {t("nav.pricing")}
          </a>
          <Link
            href={`/${locale === "en" ? "pt-BR" : "en"}`}
            className="font-body text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            {locale === "en" ? "PT" : "EN"}
          </Link>
          <Button asChild variant="ghost" size="sm" className="font-body text-sm">
            <Link href={`/${locale}/login`}>{t("nav.signIn")}</Link>
          </Button>
          <Button asChild size="sm" className="rounded-full font-body text-sm">
            <Link href={`/${locale}/login`}>{t("nav.startFree")}</Link>
          </Button>
        </div>
      </nav>

      {/* Hero -- editorial asymmetric layout */}
      <section className="relative">
        {/* Decorative background elements */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-32 -top-20 h-[500px] w-[500px] rounded-full bg-[hsl(var(--ocean)/0.06)] blur-3xl" />
          <div className="absolute -left-20 top-40 h-[400px] w-[400px] rounded-full bg-[hsl(var(--coral)/0.04)] blur-3xl" />
          <div className="absolute bottom-0 right-1/4 h-[300px] w-[300px] rounded-full bg-[hsl(var(--palm)/0.04)] blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-6xl px-6 pb-24 pt-12 sm:pb-32 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_0.9fr] lg:gap-20">
            {/* Left -- text content */}
            <div className="max-w-xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[hsl(var(--ocean)/0.15)] bg-[hsl(var(--ocean-light)/0.5)] px-4 py-1.5">
                <Globe className="h-3.5 w-3.5 text-[hsl(var(--ocean))]" />
                <span className="font-body text-xs font-medium tracking-wide text-[hsl(var(--ocean-deep))]">
                  {t("home.badge")}
                </span>
              </div>

              <h1 className="font-display text-[2.75rem] font-bold leading-[1.1] tracking-tight text-[hsl(var(--ocean-deep))] sm:text-5xl lg:text-6xl">
                {t("home.title")}
                <br />
                <span className="text-gradient-ocean">{t("home.titleAccent")}</span>
              </h1>

              <p className="mt-6 max-w-lg font-body text-lg leading-relaxed text-muted-foreground">
                {t("home.description")}
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Button
                  asChild
                  size="lg"
                  className="h-12 rounded-full px-8 text-base shadow-lg shadow-[hsl(var(--ocean)/0.2)] transition-all hover:shadow-xl hover:shadow-[hsl(var(--ocean)/0.3)]"
                >
                  <Link href={`/${locale}/login`}>
                    {t("home.cta")}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <span className="font-body text-sm text-muted-foreground">
                  {t("home.freeNote")}
                </span>
              </div>
            </div>

            {/* Right -- floating card mockup */}
            <div className="relative hidden lg:block">
              {/* Main card */}
              <div className="glass rounded-2xl p-6">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[hsl(var(--ocean-light))]">
                    <Compass className="h-5 w-5 text-[hsl(var(--ocean))]" />
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold text-foreground">{t("home.mockupTitle")}</p>
                    <p className="font-body text-xs text-muted-foreground">{t("home.mockupSubtitle")}</p>
                  </div>
                </div>

                {/* Mini schedule preview */}
                <div className="space-y-2.5">
                  {mockupItems.map((item) => (
                    <div
                      key={item.day}
                      className="flex items-center gap-3 rounded-xl border border-border bg-[hsl(var(--sand-light))] px-4 py-3"
                    >
                      <span className="shrink-0 rounded-lg bg-[hsl(var(--ocean)/0.1)] px-2 py-0.5 font-body text-xs font-semibold text-[hsl(var(--ocean))]">
                        {item.day}
                      </span>
                      <span className="flex-1 truncate font-body text-sm font-medium text-foreground">
                        {item.title}
                      </span>
                      <span className="font-body text-xs text-muted-foreground">{item.time}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Floating cost badge */}
              <div className="absolute -bottom-6 -left-8 glass rounded-xl px-5 py-3.5 glow-ocean">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(var(--coral)/0.1)]">
                    <Wallet className="h-4 w-4 text-[hsl(var(--coral))]" />
                  </div>
                  <div>
                    <p className="font-body text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{t("home.mockupPerPerson")}</p>
                    <p className="font-display text-lg font-bold text-foreground">R$ 1.590</p>
                  </div>
                </div>
              </div>

              {/* Floating share badge */}
              <div className="absolute -right-4 top-8 glass rounded-xl px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2">
                    {["bg-[hsl(var(--ocean))]", "bg-[hsl(var(--coral))]", "bg-[hsl(var(--palm))]"].map((bg, i) => (
                      <div key={i} className={`h-6 w-6 rounded-full ${bg} border-2 border-white`} />
                    ))}
                  </div>
                  <span className="font-body text-xs font-medium text-muted-foreground">{t("home.mockupFriends")}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works -- narrative journey steps */}
      <ScrollReveal>
        <section className="relative mx-auto max-w-6xl px-6 py-24">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[hsl(var(--ocean-deep))] sm:text-4xl">
              {t("home.stepsHeading")}
            </h2>
            <p className="mx-auto mt-4 max-w-xl font-body text-muted-foreground">
              {t("home.stepsSubheading")}
            </p>
          </div>
        </section>
      </ScrollReveal>

      {/* Step 1 -- Create (ocean) */}
      <ScrollReveal>
      <section className="relative mx-auto max-w-6xl px-6 pb-24">
        <div className="pointer-events-none absolute -left-40 top-0 h-[500px] w-[500px] rounded-full bg-[hsl(var(--ocean)/0.05)] blur-3xl" />
        <div className="relative grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          {/* Text -- left */}
          <div className="max-w-lg">
            <div className="mb-4 inline-flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--ocean))] font-body text-xs font-bold text-white">
                01
              </span>
              <span className="rounded-full border border-[hsl(var(--ocean)/0.2)] bg-[hsl(var(--ocean-light))] px-3 py-1 font-body text-xs font-semibold uppercase tracking-wider text-[hsl(var(--ocean))]">
                {t("home.step1Tag")}
              </span>
            </div>
            <h3 className="font-display text-3xl font-bold tracking-tight text-[hsl(var(--ocean-deep))] sm:text-4xl">
              {t("home.step1Title")}
            </h3>
            <p className="mt-4 font-body text-lg leading-relaxed text-muted-foreground">
              {t("home.step1Description")}
            </p>
            <ul className="mt-6 space-y-3">
              {[t("home.step1Bullet1"), t("home.step1Bullet2"), t("home.step1Bullet3")].map((bullet) => (
                <li key={bullet} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[hsl(var(--ocean))]" />
                  <span className="font-body text-sm text-foreground">{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Mockup -- right: AI wizard card */}
          <div className="relative flex justify-center lg:justify-end">
            <div className="glass w-full max-w-sm rounded-2xl p-6 shadow-xl shadow-[hsl(var(--ocean)/0.08)]">
              {/* Header */}
              <div className="mb-5 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[hsl(var(--ocean))]" />
                <span className="font-display text-lg font-bold text-foreground">
                  {t("home.step1MockupHeader")}
                </span>
              </div>

              {/* Destination input */}
              <div className="mb-4 rounded-xl border border-border bg-[hsl(var(--sand-light))] px-4 py-3">
                <p className="font-body text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {t("home.step1MockupWhere")}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[hsl(var(--coral))]" />
                  <span className="font-body text-sm font-medium text-foreground">Florianopolis, Brazil</span>
                </div>
              </div>

              {/* Travel style pills */}
              <div className="mb-5 flex gap-2">
                <span className="rounded-full bg-[hsl(var(--ocean))] px-4 py-1.5 font-body text-xs font-semibold text-white">
                  Adventure
                </span>
                <span className="rounded-full bg-[hsl(var(--ocean)/0.1)] px-4 py-1.5 font-body text-xs font-semibold text-[hsl(var(--ocean))]">
                  Balanced
                </span>
                <span className="rounded-full border border-border px-4 py-1.5 font-body text-xs font-medium text-muted-foreground">
                  Relaxed
                </span>
              </div>

              {/* Date + travelers row */}
              <div className="mb-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-[hsl(var(--sand-light))] px-3 py-2.5">
                  <p className="font-body text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {t("home.step1MockupDates")}
                  </p>
                  <p className="mt-0.5 font-body text-xs font-medium text-foreground">Aug 8 - 15</p>
                </div>
                <div className="rounded-xl border border-border bg-[hsl(var(--sand-light))] px-3 py-2.5">
                  <p className="font-body text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {t("home.step1MockupTravelers")}
                  </p>
                  <p className="mt-0.5 font-body text-xs font-medium text-foreground">4</p>
                </div>
              </div>

              {/* Shimmer loading bar */}
              <div className="rounded-xl bg-[hsl(var(--ocean)/0.08)] p-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-[hsl(var(--ocean))]" />
                  <span className="font-body text-xs font-medium text-[hsl(var(--ocean))]">
                    {t("home.step1MockupGenerating")}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[hsl(var(--ocean)/0.1)]">
                  <div className="h-full w-2/3 animate-shimmer rounded-full bg-gradient-to-r from-[hsl(var(--ocean)/0.3)] via-[hsl(var(--ocean)/0.6)] to-[hsl(var(--ocean)/0.3)]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      </ScrollReveal>

      {/* Step 2 -- Plan (coral) */}
      <ScrollReveal>
      <section className="relative mx-auto max-w-6xl px-6 pb-24">
        <div className="pointer-events-none absolute -right-40 top-0 h-[500px] w-[500px] rounded-full bg-[hsl(var(--coral)/0.05)] blur-3xl" />
        <div className="relative grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          {/* Mockup -- left: schedule + costs + checklist */}
          <div className="relative flex justify-center lg:justify-start order-2 lg:order-1">
            {/* Main schedule card */}
            <div className="glass w-full max-w-sm rounded-2xl p-6 shadow-xl shadow-[hsl(var(--coral)/0.08)]">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[hsl(var(--coral)/0.1)]">
                  <CalendarDays className="h-5 w-5 text-[hsl(var(--coral))]" />
                </div>
                <div>
                  <p className="font-display text-base font-bold text-foreground">{t("home.step2MockupSchedule")}</p>
                  <p className="font-body text-[10px] text-muted-foreground">Aug 8 - 15, 2026</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-3 rounded-xl border border-border bg-[hsl(var(--sand-light))] px-3 py-2.5">
                  <span className="shrink-0 rounded-lg bg-[hsl(var(--ocean)/0.1)] px-2 py-0.5 font-body text-[10px] font-semibold text-[hsl(var(--ocean))]">
                    Day 1
                  </span>
                  <span className="flex-1 truncate font-body text-xs font-medium text-foreground">
                    Arrive + Lagoa da Conceicao
                  </span>
                  <span className="font-body text-[10px] text-muted-foreground">09:50</span>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-border bg-[hsl(var(--sand-light))] px-3 py-2.5">
                  <span className="shrink-0 rounded-lg bg-[hsl(var(--coral)/0.1)] px-2 py-0.5 font-body text-[10px] font-semibold text-[hsl(var(--coral))]">
                    Day 2
                  </span>
                  <span className="flex-1 truncate font-body text-xs font-medium text-foreground">
                    Praia da Joaquina + Surf
                  </span>
                  <span className="font-body text-[10px] text-muted-foreground">06:00</span>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-border bg-[hsl(var(--sand-light))] px-3 py-2.5">
                  <span className="shrink-0 rounded-lg bg-[hsl(var(--palm)/0.1)] px-2 py-0.5 font-body text-[10px] font-semibold text-[hsl(var(--palm))]">
                    Day 3
                  </span>
                  <span className="flex-1 truncate font-body text-xs font-medium text-foreground">
                    Trilha Lagoinha do Leste
                  </span>
                  <span className="font-body text-[10px] text-muted-foreground">09:00</span>
                </div>
              </div>
            </div>

            {/* Floating cost badge -- bottom-left */}
            <div className="absolute -bottom-4 -left-2 lg:-left-6 glass rounded-xl px-4 py-3 glow-coral shadow-lg">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[hsl(var(--coral)/0.1)]">
                  <Wallet className="h-3.5 w-3.5 text-[hsl(var(--coral))]" />
                </div>
                <div>
                  <p className="font-body text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
                    {t("home.step2MockupCostLabel")}
                  </p>
                  <p className="font-display text-sm font-bold text-foreground">R$ 1.590 / person</p>
                </div>
              </div>
            </div>

            {/* Floating checklist -- top-right */}
            <div className="absolute -right-2 -top-4 lg:-right-6 glass rounded-xl px-4 py-3 shadow-lg">
              <p className="mb-2 font-body text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("home.step2MockupChecklist")}
              </p>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--palm))]" />
                  <span className="font-body text-xs text-foreground">Passport</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--palm))]" />
                  <span className="font-body text-xs text-foreground">Sunscreen</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3.5 w-3.5 rounded-full border-2 border-muted-foreground/30" />
                  <span className="font-body text-xs text-muted-foreground">Swimsuit</span>
                </div>
              </div>
            </div>
          </div>

          {/* Text -- right */}
          <div className="max-w-lg order-1 lg:order-2">
            <div className="mb-4 inline-flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--coral))] font-body text-xs font-bold text-white">
                02
              </span>
              <span className="rounded-full border border-[hsl(var(--coral)/0.2)] bg-[hsl(15_80%_95%)] px-3 py-1 font-body text-xs font-semibold uppercase tracking-wider text-[hsl(var(--coral))]">
                {t("home.step2Tag")}
              </span>
            </div>
            <h3 className="font-display text-3xl font-bold tracking-tight text-[hsl(var(--ocean-deep))] sm:text-4xl">
              {t("home.step2Title")}
            </h3>
            <p className="mt-4 font-body text-lg leading-relaxed text-muted-foreground">
              {t("home.step2Description")}
            </p>
            <ul className="mt-6 space-y-3">
              {[t("home.step2Bullet1"), t("home.step2Bullet2"), t("home.step2Bullet3")].map((bullet) => (
                <li key={bullet} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[hsl(var(--coral))]" />
                  <span className="font-body text-sm text-foreground">{bullet}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      </ScrollReveal>

      {/* Step 3 -- Share (palm) */}
      <ScrollReveal>
      <section className="relative mx-auto max-w-6xl px-6 pb-24">
        <div className="pointer-events-none absolute -left-40 top-0 h-[500px] w-[500px] rounded-full bg-[hsl(var(--palm)/0.05)] blur-3xl" />
        <div className="relative grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          {/* Text -- left */}
          <div className="max-w-lg">
            <div className="mb-4 inline-flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--palm))] font-body text-xs font-bold text-white">
                03
              </span>
              <span className="rounded-full border border-[hsl(var(--palm)/0.2)] bg-[hsl(150_40%_94%)] px-3 py-1 font-body text-xs font-semibold uppercase tracking-wider text-[hsl(var(--palm))]">
                {t("home.step3Tag")}
              </span>
            </div>
            <h3 className="font-display text-3xl font-bold tracking-tight text-[hsl(var(--ocean-deep))] sm:text-4xl">
              {t("home.step3Title")}
            </h3>
            <p className="mt-4 font-body text-lg leading-relaxed text-muted-foreground">
              {t("home.step3Description")}
            </p>
            <ul className="mt-6 space-y-3">
              {[t("home.step3Bullet1"), t("home.step3Bullet2"), t("home.step3Bullet3")].map((bullet) => (
                <li key={bullet} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[hsl(var(--palm))]" />
                  <span className="font-body text-sm text-foreground">{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Mockup -- right: collaboration card */}
          <div className="relative flex justify-center lg:justify-end">
            <div className="glass w-full max-w-sm rounded-2xl p-6 shadow-xl shadow-[hsl(var(--palm)/0.08)]">
              {/* Header */}
              <div className="mb-5 flex items-center gap-2">
                <Users className="h-5 w-5 text-[hsl(var(--palm))]" />
                <span className="font-display text-lg font-bold text-foreground">
                  {t("home.step3MockupHeader")}
                </span>
              </div>

              {/* Avatar row */}
              <div className="mb-5 flex items-center gap-3">
                <div className="flex -space-x-3">
                  {[
                    "bg-[hsl(var(--ocean))]",
                    "bg-[hsl(var(--coral))]",
                    "bg-[hsl(var(--palm))]",
                  ].map((bg, i) => (
                    <div
                      key={i}
                      className={`flex h-10 w-10 items-center justify-center rounded-full ${bg} border-2 border-white font-body text-xs font-bold text-white`}
                    >
                      {["A", "M", "J"][i]}
                    </div>
                  ))}
                </div>
                <span className="rounded-full bg-[hsl(var(--palm)/0.1)] px-3 py-1 font-body text-[10px] font-semibold text-[hsl(var(--palm))]">
                  3 members
                </span>
              </div>

              {/* Share link */}
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-[hsl(var(--sand-light))] px-4 py-3">
                <span className="flex-1 truncate font-body text-xs text-muted-foreground">
                  roteero.app/t/floripa-2026
                </span>
                <Copy className="h-4 w-4 shrink-0 text-[hsl(var(--palm))]" />
              </div>

              {/* Role badges */}
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[hsl(var(--ocean))] px-3 py-1 font-body text-[10px] font-bold text-white">
                  Editor
                </span>
                <span className="rounded-full border border-border px-3 py-1 font-body text-[10px] font-medium text-muted-foreground">
                  Viewer
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
      </ScrollReveal>

      {/* Step 4 -- Go (ocean gradient) */}
      <ScrollReveal>
      <section className="relative mx-auto max-w-6xl px-6 pb-24">
        <div className="pointer-events-none absolute -right-40 top-0 h-[500px] w-[500px] rounded-full bg-[hsl(var(--ocean)/0.05)] blur-3xl" />
        <div className="relative grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          {/* Mockup -- left: mobile phone card */}
          <div className="relative flex justify-center lg:justify-start order-2 lg:order-1">
            <div className="glass mx-auto w-64 rounded-[2rem] p-5 shadow-xl shadow-[hsl(var(--ocean)/0.1)]">
              {/* Phone notch */}
              <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-foreground/10" />

              {/* Language toggle */}
              <div className="mb-4 flex justify-center gap-1 rounded-full bg-[hsl(var(--sand-light))] p-1">
                <span className="rounded-full bg-[hsl(var(--ocean))] px-3 py-1 font-body text-[10px] font-bold text-white">
                  EN
                </span>
                <span className="rounded-full px-3 py-1 font-body text-[10px] font-medium text-muted-foreground">
                  PT
                </span>
              </div>

              {/* Mini trip header */}
              <div className="mb-3 flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[hsl(var(--coral))]" />
                <span className="font-display text-sm font-bold text-foreground">Floripa 2026</span>
              </div>

              {/* Mini schedule rows */}
              <div className="mb-4 space-y-2">
                <div className="flex items-center gap-2 rounded-lg border border-border bg-[hsl(var(--sand-light))] px-3 py-2">
                  <span className="rounded bg-[hsl(var(--ocean)/0.1)] px-1.5 py-0.5 font-body text-[9px] font-semibold text-[hsl(var(--ocean))]">
                    D1
                  </span>
                  <span className="flex-1 truncate font-body text-[10px] font-medium text-foreground">
                    Lagoa da Conceicao
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-border bg-[hsl(var(--sand-light))] px-3 py-2">
                  <span className="rounded bg-[hsl(var(--coral)/0.1)] px-1.5 py-0.5 font-body text-[9px] font-semibold text-[hsl(var(--coral))]">
                    D2
                  </span>
                  <span className="flex-1 truncate font-body text-[10px] font-medium text-foreground">
                    Praia da Joaquina
                  </span>
                </div>
              </div>

              {/* Open in Maps button */}
              <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-[hsl(var(--ocean))] px-4 py-2.5 font-body text-xs font-semibold text-white shadow-md shadow-[hsl(var(--ocean)/0.25)]">
                <Map className="h-3.5 w-3.5" />
                {t("home.step4MockupMaps")}
              </button>
            </div>
          </div>

          {/* Text -- right */}
          <div className="max-w-lg order-1 lg:order-2">
            <div className="mb-4 inline-flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[hsl(var(--ocean))] to-[hsl(var(--ocean-deep))] font-body text-xs font-bold text-white">
                04
              </span>
              <span className="rounded-full border border-[hsl(var(--ocean)/0.2)] bg-[hsl(var(--ocean-light))] px-3 py-1 font-body text-xs font-semibold uppercase tracking-wider text-[hsl(var(--ocean))]">
                {t("home.step4Tag")}
              </span>
            </div>
            <h3 className="font-display text-3xl font-bold tracking-tight text-[hsl(var(--ocean-deep))] sm:text-4xl">
              {t("home.step4Title")}
            </h3>
            <p className="mt-4 font-body text-lg leading-relaxed text-muted-foreground">
              {t("home.step4Description")}
            </p>
            <ul className="mt-6 space-y-3">
              {[t("home.step4Bullet1"), t("home.step4Bullet2"), t("home.step4Bullet3")].map((bullet) => (
                <li key={bullet} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[hsl(var(--ocean))]" />
                  <span className="font-body text-sm text-foreground">{bullet}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      </ScrollReveal>

      {/* Pricing */}
      <ScrollReveal>
      <section id="pricing">
        <PricingSection locale={locale} t={pricingStrings} />
      </section>
      </ScrollReveal>

      {/* Bottom CTA -- dramatic gradient with depth */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(var(--ocean-deep))] via-[hsl(var(--ocean))] to-[hsl(210_70%_35%)]" />
        <div className="absolute inset-0 dot-grid opacity-30" />
        <div className="relative mx-auto max-w-3xl px-6 py-24 text-center">
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
            {t("home.ctaHeading")}
          </h2>
          <p className="mt-5 font-body text-lg text-white/70">
            {t("home.ctaSubheading")}
          </p>
          <div className="mt-10">
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="h-12 rounded-full px-8 text-base font-semibold text-[hsl(var(--ocean-deep))] shadow-xl transition-all hover:shadow-2xl"
            >
              <Link href={`/${locale}/login`}>
                {t("home.ctaButton")}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-6 py-8 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[hsl(var(--coral))]" />
            <span className="font-display text-sm font-semibold text-foreground">
              {t("home.footerBrand")}
            </span>
          </div>
          <nav className="flex gap-6 font-body text-sm text-muted-foreground">
            <a href="#pricing" className="transition-colors hover:text-foreground">
              {t("nav.pricing")}
            </a>
            <Link href={`/${locale}/login`} className="transition-colors hover:text-foreground">
              {t("nav.signIn")}
            </Link>
            <Link
              href={`/${locale === "en" ? "pt-BR" : "en"}`}
              className="transition-colors hover:text-foreground"
            >
              {locale === "en" ? "PT" : "EN"}
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
