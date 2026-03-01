# Landing Page Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Redesign the landing page with a narrative journey (Create → Plan → Share → Go), inline 3-tier pricing (Discover/Explorer/Nomad), and remove the separate pricing page.

**Architecture:** The landing page (`app/[locale]/page.tsx`) is a server component that imports client sub-components where interactivity is needed (pricing toggle). New i18n strings go in both locale files. The narrative steps use alternating layouts with CSS glass mockups. Pricing uses locale-based currency detection.

**Tech Stack:** Next.js App Router, Tailwind CSS, Lucide icons, existing shadcn/ui Button component, CSS animations

---

### Task 1: Add i18n strings for narrative steps and pricing

**Files:**
- Modify: `lib/i18n/locales/en.json`
- Modify: `lib/i18n/locales/pt-BR.json`

**Step 1: Add all new English strings**

Add these keys to `lib/i18n/locales/en.json` (before the closing `}`):

```json
  "home.stepsHeading": "How it works",
  "home.stepsSubheading": "From first spark to boarding pass — in four simple steps.",

  "home.step1Label": "01",
  "home.step1Tag": "Create",
  "home.step1Title": "Start with a spark",
  "home.step1Description": "Tell us where you're going, pick your vibe, and let our AI craft a personalized itinerary in seconds. Adventure, relaxation, foodie — your trip, your style.",
  "home.step1Feature1": "AI-powered trip generation",
  "home.step1Feature2": "Choose your vibe, pace & budget",
  "home.step1Feature3": "Instant day-by-day itinerary",

  "home.step2Label": "02",
  "home.step2Tag": "Plan",
  "home.step2Title": "Every detail, beautifully organized",
  "home.step2Description": "Build day-by-day schedules with locations and times. Track costs and split expenses fairly. Pack your bags with smart checklists.",
  "home.step2Feature1": "Visual day-by-day schedules",
  "home.step2Feature2": "Cost tracking & per-person splitting",
  "home.step2Feature3": "Packing checklists with progress",

  "home.step3Label": "03",
  "home.step3Tag": "Share",
  "home.step3Title": "Bring everyone together",
  "home.step3Description": "Invite your travel crew by email, assign viewer or editor roles, and collaborate in real-time. Or share a public link for read-only access.",
  "home.step3Feature1": "Real-time collaboration",
  "home.step3Feature2": "Invite by email with roles",
  "home.step3Feature3": "Public shareable trip link",

  "home.step4Label": "04",
  "home.step4Tag": "Go",
  "home.step4Title": "Ready when you are",
  "home.step4Description": "Access your trip on any device. Navigate with Google Maps links. Switch languages on the fly. Everything stays synced, everywhere.",
  "home.step4Feature1": "Mobile-ready responsive design",
  "home.step4Feature2": "Google Maps integration",
  "home.step4Feature3": "Multi-language support",

  "home.step1MockupDestination": "Florianopolis, Brazil",
  "home.step1MockupVibe": "Adventure",
  "home.step1MockupPace": "Balanced",
  "home.step1MockupGenerating": "Generating your trip...",
  "home.step2MockupChecklist1": "Passport",
  "home.step2MockupChecklist2": "Sunscreen",
  "home.step2MockupChecklist3": "Swimsuit",
  "home.step3MockupInvite": "Invite your crew",
  "home.step3MockupLink": "roteero.app/t/floripa-2026",
  "home.step3MockupRole": "Editor",
  "home.step4MockupLang": "EN / PT",
  "home.step4MockupMaps": "Open in Maps",

  "pricing.sectionHeading": "Choose your adventure",
  "pricing.sectionSubheading": "Start free, upgrade as your trips grow.",
  "pricing.monthly": "Monthly",
  "pricing.annual": "Annual",
  "pricing.save20": "Save 20%",
  "pricing.discoverTier": "Discover",
  "pricing.discoverPrice": "Free",
  "pricing.discoverDescription": "Perfect for your first trip.",
  "pricing.discoverCta": "Start free",
  "pricing.discoverFeature1": "Up to 3 trips",
  "pricing.discoverFeature2": "Schedule, checklist & costs",
  "pricing.discoverFeature3": "Share via public link",
  "pricing.discoverFeature4": "Google Maps integration",
  "pricing.explorerTier": "Explorer",
  "pricing.explorerMonthlyUsd": "$9.99",
  "pricing.explorerAnnualUsd": "$7.99",
  "pricing.explorerMonthlyBrl": "R$ 19,90",
  "pricing.explorerAnnualBrl": "R$ 15,90",
  "pricing.explorerDescription": "For travelers who want more.",
  "pricing.explorerCta": "Start exploring",
  "pricing.explorerBadge": "Most Popular",
  "pricing.explorerFeature1": "Everything in Discover",
  "pricing.explorerFeature2": "Unlimited trips",
  "pricing.explorerFeature3": "AI trip generation",
  "pricing.explorerFeature4": "Invite collaborators",
  "pricing.explorerFeature5": "Cost splitting per person",
  "pricing.nomadTier": "Nomad",
  "pricing.nomadMonthlyUsd": "$29.99",
  "pricing.nomadAnnualUsd": "$23.99",
  "pricing.nomadMonthlyBrl": "R$ 39,90",
  "pricing.nomadAnnualBrl": "R$ 31,90",
  "pricing.nomadDescription": "The complete travel toolkit.",
  "pricing.nomadCta": "Go nomad",
  "pricing.nomadFeature1": "Everything in Explorer",
  "pricing.nomadFeature2": "Custom themes",
  "pricing.nomadFeature3": "Export to PDF",
  "pricing.nomadFeature4": "Priority support",
  "pricing.perMonthShort": "/mo",
  "pricing.billedAnnually": "billed annually"
```

**Step 2: Add all new Portuguese strings**

Add equivalent keys to `lib/i18n/locales/pt-BR.json`:

```json
  "home.stepsHeading": "Como funciona",
  "home.stepsSubheading": "Da primeira ideia ao embarque — em quatro passos simples.",

  "home.step1Label": "01",
  "home.step1Tag": "Criar",
  "home.step1Title": "Comece com uma ideia",
  "home.step1Description": "Diga para onde vai, escolha seu estilo, e deixe nossa IA criar um roteiro personalizado em segundos. Aventura, relaxamento, gastronomia — sua viagem, seu jeito.",
  "home.step1Feature1": "Geração de viagem com IA",
  "home.step1Feature2": "Escolha estilo, ritmo e orçamento",
  "home.step1Feature3": "Roteiro dia a dia instantâneo",

  "home.step2Label": "02",
  "home.step2Tag": "Planejar",
  "home.step2Title": "Cada detalhe, lindamente organizado",
  "home.step2Description": "Crie cronogramas dia a dia com locais e horários. Acompanhe custos e divida despesas de forma justa. Faça suas malas com checklists inteligentes.",
  "home.step2Feature1": "Cronogramas visuais dia a dia",
  "home.step2Feature2": "Controle de custos e divisão por pessoa",
  "home.step2Feature3": "Checklists de viagem com progresso",

  "home.step3Label": "03",
  "home.step3Tag": "Compartilhar",
  "home.step3Title": "Reúna todo mundo",
  "home.step3Description": "Convide sua galera por email, defina permissões de visualização ou edição e colabore em tempo real. Ou compartilhe um link público para acesso somente leitura.",
  "home.step3Feature1": "Colaboração em tempo real",
  "home.step3Feature2": "Convite por email com permissões",
  "home.step3Feature3": "Link público compartilhável",

  "home.step4Label": "04",
  "home.step4Tag": "Partir",
  "home.step4Title": "Pronto quando você estiver",
  "home.step4Description": "Acesse sua viagem em qualquer dispositivo. Navegue com links do Google Maps. Troque de idioma na hora. Tudo sempre sincronizado.",
  "home.step4Feature1": "Design responsivo para celular",
  "home.step4Feature2": "Integração com Google Maps",
  "home.step4Feature3": "Suporte multi-idioma",

  "home.step1MockupDestination": "Florianópolis, Brasil",
  "home.step1MockupVibe": "Aventura",
  "home.step1MockupPace": "Equilibrado",
  "home.step1MockupGenerating": "Gerando sua viagem...",
  "home.step2MockupChecklist1": "Passaporte",
  "home.step2MockupChecklist2": "Protetor solar",
  "home.step2MockupChecklist3": "Roupa de banho",
  "home.step3MockupInvite": "Convide sua galera",
  "home.step3MockupLink": "roteero.app/t/floripa-2026",
  "home.step3MockupRole": "Editor",
  "home.step4MockupLang": "EN / PT",
  "home.step4MockupMaps": "Abrir no Maps",

  "pricing.sectionHeading": "Escolha sua aventura",
  "pricing.sectionSubheading": "Comece grátis, evolua conforme suas viagens crescem.",
  "pricing.monthly": "Mensal",
  "pricing.annual": "Anual",
  "pricing.save20": "Economize 20%",
  "pricing.discoverTier": "Discover",
  "pricing.discoverPrice": "Grátis",
  "pricing.discoverDescription": "Perfeito para sua primeira viagem.",
  "pricing.discoverCta": "Comece grátis",
  "pricing.discoverFeature1": "Até 3 viagens",
  "pricing.discoverFeature2": "Cronograma, checklist e custos",
  "pricing.discoverFeature3": "Compartilhe via link público",
  "pricing.discoverFeature4": "Integração com Google Maps",
  "pricing.explorerTier": "Explorer",
  "pricing.explorerMonthlyUsd": "$9.99",
  "pricing.explorerAnnualUsd": "$7.99",
  "pricing.explorerMonthlyBrl": "R$ 19,90",
  "pricing.explorerAnnualBrl": "R$ 15,90",
  "pricing.explorerDescription": "Para viajantes que querem mais.",
  "pricing.explorerCta": "Comece a explorar",
  "pricing.explorerBadge": "Mais Popular",
  "pricing.explorerFeature1": "Tudo do Discover",
  "pricing.explorerFeature2": "Viagens ilimitadas",
  "pricing.explorerFeature3": "Geração de viagem com IA",
  "pricing.explorerFeature4": "Convide colaboradores",
  "pricing.explorerFeature5": "Divisão de custos por pessoa",
  "pricing.nomadTier": "Nomad",
  "pricing.nomadMonthlyUsd": "$29.99",
  "pricing.nomadAnnualUsd": "$23.99",
  "pricing.nomadMonthlyBrl": "R$ 39,90",
  "pricing.nomadAnnualBrl": "R$ 31,90",
  "pricing.nomadDescription": "O kit completo de viagem.",
  "pricing.nomadCta": "Seja nômade",
  "pricing.nomadFeature1": "Tudo do Explorer",
  "pricing.nomadFeature2": "Temas personalizados",
  "pricing.nomadFeature3": "Exportar para PDF",
  "pricing.nomadFeature4": "Suporte prioritário",
  "pricing.perMonthShort": "/mês",
  "pricing.billedAnnually": "cobrado anualmente"
```

**Step 3: Verify JSON is valid**

Run: `node -e "JSON.parse(require('fs').readFileSync('lib/i18n/locales/en.json','utf8')); console.log('en.json OK')" && node -e "JSON.parse(require('fs').readFileSync('lib/i18n/locales/pt-BR.json','utf8')); console.log('pt-BR.json OK')"`

Expected: Both print "OK"

**Step 4: Commit**

```bash
git add lib/i18n/locales/en.json lib/i18n/locales/pt-BR.json
git commit -m "feat: add i18n strings for narrative steps and 3-tier pricing"
```

---

### Task 2: Create the PricingSection client component

**Files:**
- Create: `components/PricingSection.tsx`

**Step 1: Create the pricing section component**

This is a `"use client"` component because it manages the monthly/annual toggle state. It receives all translated strings as props from the server parent.

```tsx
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
```

**Step 2: Verify the component compiles**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`

Expected: No errors related to PricingSection

**Step 3: Commit**

```bash
git add components/PricingSection.tsx
git commit -m "feat: add PricingSection client component with monthly/annual toggle"
```

---

### Task 3: Rebuild the landing page with narrative steps and pricing

**Files:**
- Modify: `app/[locale]/page.tsx`

**Step 1: Rewrite the landing page**

Replace the entire content of `app/[locale]/page.tsx` with the new version that includes:
- Existing hero (unchanged structure)
- Replace the old 3-card features section with 4 narrative step sections
- Import and render the `PricingSection` component
- Keep existing bottom CTA and footer
- Update nav pricing link to `#pricing` anchor

The narrative steps use a reusable pattern: each step has a text side with numbered label, tag, title, description, and 3 feature bullets, plus a visual mockup side built with glass cards.

Key implementation details:

**Step data array** — define the 4 steps with all their i18n keys, accent colors, and layout direction:
```tsx
const steps = [
  {
    label: t("home.step1Label"),
    tag: t("home.step1Tag"),
    title: t("home.step1Title"),
    description: t("home.step1Description"),
    features: [t("home.step1Feature1"), t("home.step1Feature2"), t("home.step1Feature3")],
    accent: "ocean",
    reverse: false,
  },
  // ... steps 2-4 with alternating reverse: true/false
];
```

**Step section layout** — alternating grid with `lg:grid-cols-2`, using `order-last` / `order-first` to flip sides:
```tsx
<div className={`grid items-center gap-12 lg:grid-cols-2 lg:gap-20`}>
  <div className={reverse ? "lg:order-last" : ""}>
    {/* Text content: label, tag, title, description, features */}
  </div>
  <div className={reverse ? "lg:order-first" : ""}>
    {/* Visual mockup */}
  </div>
</div>
```

**Visual mockups** — each step has a unique glass card mockup:
- Step 1 (Create): Wizard-style card with destination, vibe/pace pills, and a shimmer "generating" bar
- Step 2 (Plan): Schedule timeline rows + mini cost card + checklist items
- Step 3 (Share): Invite card with avatar circles, share link, and role badge
- Step 4 (Go): Phone-shaped frame with trip view, language toggle, and maps button

**Nav pricing link** — change from `/${locale}/pricing` to `#pricing`

**Pricing section** — pass all i18n strings as a flat object to the client component:
```tsx
const pricingStrings: Record<string, string> = {};
const pricingKeys = [
  "pricing.sectionHeading", "pricing.sectionSubheading",
  "pricing.monthly", "pricing.annual", "pricing.save20",
  // ... all pricing.* keys
];
for (const key of pricingKeys) {
  pricingStrings[key] = t(key);
}

<PricingSection locale={locale} t={pricingStrings} />
```

**Footer pricing link** — also change to `#pricing`

**Step 2: Verify the page renders**

Run: `npm run build 2>&1 | tail -20`

Expected: Build succeeds with no errors

**Step 3: Commit**

```bash
git add app/[locale]/page.tsx
git commit -m "feat: rebuild landing page with narrative journey steps and inline pricing"
```

---

### Task 4: Remove the separate pricing page

**Files:**
- Delete: `app/[locale]/pricing/page.tsx`

**Step 1: Delete the pricing page**

```bash
rm app/[locale]/pricing/page.tsx
rmdir app/[locale]/pricing
```

**Step 2: Verify build still works**

Run: `npm run build 2>&1 | tail -20`

Expected: Build succeeds. No broken imports referencing the pricing page.

**Step 3: Commit**

```bash
git add -A
git commit -m "chore: remove separate pricing page (now inline on landing)"
```

---

### Task 5: Add scroll-reveal animations

**Files:**
- Modify: `app/globals.css`

**Step 1: Add a CSS scroll-reveal utility**

Add to the `@layer utilities` section in `globals.css`:

```css
  /* Scroll reveal — elements start hidden and animate in when visible */
  .reveal {
    opacity: 0;
    transform: translateY(24px);
    transition: opacity 0.7s ease-out, transform 0.7s ease-out;
  }
  .reveal.revealed {
    opacity: 1;
    transform: translateY(0);
  }
```

**Step 2: Create a minimal client wrapper for scroll observation**

Create `components/ScrollReveal.tsx`:

```tsx
"use client";

import { useEffect, useRef } from "react";

export function ScrollReveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("revealed");
          observer.unobserve(el);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  );
}
```

**Step 3: Wrap each narrative step and pricing section with ScrollReveal in the landing page**

In `app/[locale]/page.tsx`, import `ScrollReveal` and wrap each step section and the pricing section:

```tsx
import { ScrollReveal } from "@/components/ScrollReveal";

// Around each step:
<ScrollReveal>
  <section className="...">...</section>
</ScrollReveal>

// Around pricing:
<ScrollReveal>
  <PricingSection locale={locale} t={pricingStrings} />
</ScrollReveal>
```

**Step 4: Verify animations work**

Run: `npm run dev` and scroll the landing page. Each section should fade up into view.

**Step 5: Commit**

```bash
git add app/globals.css components/ScrollReveal.tsx app/[locale]/page.tsx
git commit -m "feat: add scroll-reveal animations to landing page sections"
```

---

### Task 6: Visual polish and build verification

**Files:**
- Modify: `app/[locale]/page.tsx` (if needed)
- Modify: `components/PricingSection.tsx` (if needed)

**Step 1: Run the full build**

Run: `npm run build`

Expected: Build succeeds with no errors or warnings.

**Step 2: Run lint**

Run: `npm run lint`

Expected: No lint errors.

**Step 3: Visual check**

Run: `npm run dev`

Open `http://localhost:3000/en` and `http://localhost:3000/pt-BR`. Verify:
- [ ] Hero section renders correctly
- [ ] All 4 narrative steps render with alternating layouts
- [ ] Step mockup cards display correctly
- [ ] Pricing section shows 3 tiers
- [ ] Monthly/annual toggle works and updates prices
- [ ] Currency shows USD on /en and BRL on /pt-BR
- [ ] "Most Popular" badge appears on Explorer
- [ ] Scroll-reveal animations trigger on scroll
- [ ] Nav pricing link scrolls to #pricing
- [ ] Footer pricing link scrolls to #pricing
- [ ] Mobile responsive layout works
- [ ] No console errors

**Step 4: Fix any issues found and commit**

```bash
git add -A
git commit -m "fix: visual polish and final adjustments to landing page"
```
