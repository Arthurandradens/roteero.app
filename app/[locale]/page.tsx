import Link from "next/link";
import { MapPin, CalendarDays, Wallet, Share2, ArrowRight, Compass, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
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

  const features = [
    {
      icon: CalendarDays,
      title: t("home.feature1Title"),
      description: t("home.feature1Description"),
      accent: "ocean" as const,
    },
    {
      icon: Wallet,
      title: t("home.feature2Title"),
      description: t("home.feature2Description"),
      accent: "coral" as const,
    },
    {
      icon: Share2,
      title: t("home.feature3Title"),
      description: t("home.feature3Description"),
      accent: "palm" as const,
    },
  ];

  const mockupItems = [
    { day: t("home.mockupDay1"), title: t("home.mockupDay1Title"), time: "09:50" },
    { day: t("home.mockupDay2"), title: t("home.mockupDay2Title"), time: "06:00" },
    { day: t("home.mockupDay3"), title: t("home.mockupDay3Title"), time: "09:00" },
  ];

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
          <Link
            href={`/${locale}/pricing`}
            className="hidden font-body text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:block"
          >
            {t("nav.pricing")}
          </Link>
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

      {/* Hero — editorial asymmetric layout */}
      <section className="relative">
        {/* Decorative background elements */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-32 -top-20 h-[500px] w-[500px] rounded-full bg-[hsl(var(--ocean)/0.06)] blur-3xl" />
          <div className="absolute -left-20 top-40 h-[400px] w-[400px] rounded-full bg-[hsl(var(--coral)/0.04)] blur-3xl" />
          <div className="absolute bottom-0 right-1/4 h-[300px] w-[300px] rounded-full bg-[hsl(var(--palm)/0.04)] blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-6xl px-6 pb-24 pt-12 sm:pb-32 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_0.9fr] lg:gap-20">
            {/* Left — text content */}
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

            {/* Right — floating card mockup */}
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

      {/* Features — card grid with accent colors */}
      <section className="relative mx-auto max-w-6xl px-6 py-24">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight text-[hsl(var(--ocean-deep))] sm:text-4xl">
            {t("home.featuresHeading")}
          </h2>
          <p className="mx-auto mt-4 max-w-xl font-body text-muted-foreground">
            {t("home.featuresSubheading")}
          </p>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          {features.map((feature) => {
            const colors = accentColors[feature.accent];
            return (
              <div
                key={feature.title}
                className={`group rounded-2xl border ${colors.border} bg-card p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`}
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${colors.bg} transition-transform duration-300 group-hover:scale-110`}
                >
                  <feature.icon className={`h-6 w-6 ${colors.text}`} />
                </div>
                <h3 className="mt-6 font-display text-xl font-bold text-foreground">
                  {feature.title}
                </h3>
                <p className="mt-3 font-body text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA — dramatic gradient with depth */}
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
            <Link href={`/${locale}/pricing`} className="transition-colors hover:text-foreground">
              {t("nav.pricing")}
            </Link>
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
