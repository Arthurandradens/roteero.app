# i18n Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add multilanguage support (pt-BR + en) with URL prefix routing for public pages and profile-based language for authenticated pages.

**Architecture:** Hybrid i18n — public routes live under `app/[locale]/` with middleware-based locale detection from `Accept-Language`. Authenticated routes stay at their current paths under `app/(app)/` and read language from `profiles.language`. Translation uses simple JSON dictionaries loaded server-side, with a React context for client components.

**Tech Stack:** Next.js App Router, no external i18n library, JSON dictionaries, Supabase (profile column)

---

### Task 1: Create i18n config and dictionary loader

**Files:**
- Create: `lib/i18n/config.ts`
- Create: `lib/i18n/get-dictionary.ts`
- Create: `lib/i18n/locales/en.json`
- Create: `lib/i18n/locales/pt-BR.json`

**Step 1: Create `lib/i18n/config.ts`**

```ts
export const locales = ["en", "pt-BR"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "pt-BR";

export function isValidLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}
```

**Step 2: Create `lib/i18n/get-dictionary.ts`**

```ts
import type { Locale } from "./config";

const dictionaries = {
  en: () => import("./locales/en.json").then((m) => m.default),
  "pt-BR": () => import("./locales/pt-BR.json").then((m) => m.default),
};

export type Dictionary = Awaited<ReturnType<(typeof dictionaries)["en"]>>;

export const getDictionary = async (locale: Locale): Promise<Dictionary> =>
  dictionaries[locale]();
```

**Step 3: Create starter `lib/i18n/locales/en.json`**

Start with all UI strings across the app. This is the full set — every hardcoded string in every component gets a key here. Organized by page/component namespace.

```json
{
  "nav.pricing": "Pricing",
  "nav.signIn": "Sign in",
  "nav.startFree": "Start free",
  "nav.newTrip": "New Trip",

  "home.badge": "Trip planning, reimagined",
  "home.title": "Plan your trip.",
  "home.titleAccent": "Share the adventure.",
  "home.description": "Create stunning itineraries, split costs with friends, and keep everyone on the same page — from the first idea to the last sunset.",
  "home.cta": "Start planning",
  "home.freeNote": "Free forever. No credit card.",
  "home.mockupTitle": "Trip Floripa 2026",
  "home.mockupSubtitle": "8 days in Florianopolis",
  "home.mockupPerPerson": "Per person",
  "home.mockupFriends": "+3 friends",
  "home.featuresHeading": "Everything for the perfect trip",
  "home.featuresSubheading": "From itinerary planning to expense tracking, roteero keeps your group trip organized and stress-free.",
  "home.feature1Title": "Beautiful itineraries",
  "home.feature1Description": "Build day-by-day schedules with locations, times, and Google Maps links. Your trip, beautifully organized.",
  "home.feature2Title": "Track costs together",
  "home.feature2Description": "Split expenses, track who paid what, and keep everyone on the same page. No more spreadsheet chaos.",
  "home.feature3Title": "Share with one link",
  "home.feature3Description": "Invite your travel crew with a single link. Everyone sees the plan, everyone stays in sync.",
  "home.ctaHeading": "Ready to plan your next adventure?",
  "home.ctaSubheading": "Start planning for free. No credit card required.",
  "home.ctaButton": "Get started for free",
  "home.footerBrand": "roteero.app",

  "login.tagline": "Organize your trips, share with friends.",
  "login.google": "Continue with Google",
  "login.github": "Continue with GitHub",
  "login.terms": "By continuing, you agree to our terms of service.",

  "pricing.heading": "Simple pricing",
  "pricing.subheading": "Start planning for free. Upgrade when you need more.",
  "pricing.freeTier": "Free",
  "pricing.freePrice": "R$ 0",
  "pricing.freeDescription": "Everything you need to plan a trip.",
  "pricing.proTier": "Pro",
  "pricing.proPrice": "R$ 9,90",
  "pricing.proDescription": "For groups who want to plan together.",
  "pricing.perMonth": "/month",
  "pricing.getStarted": "Get Started",
  "pricing.comingSoon": "Coming Soon",
  "pricing.featureUnlimitedTrips": "Create unlimited trips",
  "pricing.featureSections": "Schedule, checklist & costs",
  "pricing.featureShareLink": "Share via public link",
  "pricing.featureCollaborate": "Invite friends to collaborate",
  "pricing.featureSplitCosts": "Split costs per person",
  "pricing.featureThemes": "Custom themes",
  "pricing.featureExport": "Export to PDF",
  "pricing.featureEverythingFree": "Everything in Free",

  "dashboard.yourTrips": "Your Trips",
  "dashboard.noTrips": "No trips yet",
  "dashboard.noTripsDescription": "Create your first trip and start planning your next adventure.",
  "dashboard.createTrip": "Create Trip",

  "tripCard.noDates": "No dates set",
  "tripCard.share": "Share",

  "newTrip.heading": "Create a new trip",
  "newTrip.titleLabel": "Trip title",
  "newTrip.titlePlaceholder": "e.g. Summer in Barcelona",
  "newTrip.destinationLabel": "Destination",
  "newTrip.destinationPlaceholder": "e.g. Barcelona, Spain",
  "newTrip.startDateLabel": "Start date",
  "newTrip.endDateLabel": "End date",
  "newTrip.submit": "Create Trip",

  "tripView.footer": "Made with roteero.app",
  "tripView.notFound": "Trip Not Found",
  "tripView.tripTo": "Trip to {destination}",
  "tripView.viewSchedule": "View Schedule",
  "tripView.countdown.days": "Days",
  "tripView.countdown.hours": "Hours",
  "tripView.countdown.min": "Min",
  "tripView.countdown.sec": "Sec",
  "tripView.schedule": "Schedule",
  "tripView.checklist": "Checklist",
  "tripView.checklistSubtitle": "Make sure you have everything packed.",
  "tripView.checklistProgress": "{checked} of {total} packed",
  "tripView.costs": "Costs",
  "tripView.costsSubtitle": "Estimated costs for this trip.",
  "tripView.totalPerPerson": "Total per person",
  "tripView.perPerson": "/ person",

  "editor.settings": "Settings",
  "editor.title": "Title",
  "editor.destination": "Destination",
  "editor.startDate": "Start date",
  "editor.endDate": "End date",
  "editor.sections": "Sections",
  "editor.schedule": "Schedule",
  "editor.checklist": "Checklist",
  "editor.costs": "Costs",
  "editor.share": "Share",
  "editor.copyLink": "Copy Share Link",
  "editor.copied": "Copied!",
  "editor.deleteTrip": "Delete Trip",
  "editor.deleteConfirm": "Are you sure you want to delete this trip? This cannot be undone.",
  "editor.addDay": "Add Day",
  "editor.addActivity": "Add Activity",
  "editor.addItem": "Add Item",
  "editor.addCost": "Add Cost",
  "editor.noItems": "No items yet. Add one above.",
  "editor.total": "Total",

  "common.maps": "Maps",
  "common.language": "Language",
  "common.english": "English",
  "common.portuguese": "Português"
}
```

**Step 4: Create `lib/i18n/locales/pt-BR.json`**

Same keys, Portuguese values:

```json
{
  "nav.pricing": "Preços",
  "nav.signIn": "Entrar",
  "nav.startFree": "Comece grátis",
  "nav.newTrip": "Nova Viagem",

  "home.badge": "Planejamento de viagem, reinventado",
  "home.title": "Planeje sua viagem.",
  "home.titleAccent": "Compartilhe a aventura.",
  "home.description": "Crie roteiros incríveis, divida custos com amigos e mantenha todos na mesma página — da primeira ideia ao último pôr do sol.",
  "home.cta": "Comece a planejar",
  "home.freeNote": "Grátis para sempre. Sem cartão de crédito.",
  "home.mockupTitle": "Trip Floripa 2026",
  "home.mockupSubtitle": "8 dias em Florianópolis",
  "home.mockupPerPerson": "Por pessoa",
  "home.mockupFriends": "+3 amigos",
  "home.featuresHeading": "Tudo para a viagem perfeita",
  "home.featuresSubheading": "Do planejamento do roteiro ao controle de gastos, o roteero mantém sua viagem em grupo organizada e sem estresse.",
  "home.feature1Title": "Roteiros bonitos",
  "home.feature1Description": "Crie cronogramas dia a dia com locais, horários e links do Google Maps. Sua viagem, lindamente organizada.",
  "home.feature2Title": "Controle de custos",
  "home.feature2Description": "Divida despesas, acompanhe quem pagou o quê e mantenha todos informados. Chega de caos em planilhas.",
  "home.feature3Title": "Compartilhe com um link",
  "home.feature3Description": "Convide seu grupo de viagem com um único link. Todos veem o plano, todos ficam sincronizados.",
  "home.ctaHeading": "Pronto para planejar sua próxima aventura?",
  "home.ctaSubheading": "Comece a planejar de graça. Sem cartão de crédito.",
  "home.ctaButton": "Comece gratuitamente",
  "home.footerBrand": "roteero.app",

  "login.tagline": "Organize suas viagens, compartilhe com amigos.",
  "login.google": "Continuar com Google",
  "login.github": "Continuar com GitHub",
  "login.terms": "Ao continuar, você concorda com nossos termos de serviço.",

  "pricing.heading": "Preço simples",
  "pricing.subheading": "Comece a planejar de graça. Atualize quando precisar.",
  "pricing.freeTier": "Grátis",
  "pricing.freePrice": "R$ 0",
  "pricing.freeDescription": "Tudo que você precisa para planejar uma viagem.",
  "pricing.proTier": "Pro",
  "pricing.proPrice": "R$ 9,90",
  "pricing.proDescription": "Para grupos que querem planejar juntos.",
  "pricing.perMonth": "/mês",
  "pricing.getStarted": "Começar",
  "pricing.comingSoon": "Em Breve",
  "pricing.featureUnlimitedTrips": "Crie viagens ilimitadas",
  "pricing.featureSections": "Cronograma, checklist e custos",
  "pricing.featureShareLink": "Compartilhe via link público",
  "pricing.featureCollaborate": "Convide amigos para colaborar",
  "pricing.featureSplitCosts": "Divida custos por pessoa",
  "pricing.featureThemes": "Temas personalizados",
  "pricing.featureExport": "Exportar para PDF",
  "pricing.featureEverythingFree": "Tudo do plano Grátis",

  "dashboard.yourTrips": "Suas Viagens",
  "dashboard.noTrips": "Nenhuma viagem ainda",
  "dashboard.noTripsDescription": "Crie sua primeira viagem e comece a planejar sua próxima aventura.",
  "dashboard.createTrip": "Criar Viagem",

  "tripCard.noDates": "Sem datas definidas",
  "tripCard.share": "Compartilhar",

  "newTrip.heading": "Criar nova viagem",
  "newTrip.titleLabel": "Título da viagem",
  "newTrip.titlePlaceholder": "ex: Verão em Barcelona",
  "newTrip.destinationLabel": "Destino",
  "newTrip.destinationPlaceholder": "ex: Barcelona, Espanha",
  "newTrip.startDateLabel": "Data de início",
  "newTrip.endDateLabel": "Data de término",
  "newTrip.submit": "Criar Viagem",

  "tripView.footer": "Feito com roteero.app",
  "tripView.notFound": "Viagem Não Encontrada",
  "tripView.tripTo": "Viagem para {destination}",
  "tripView.viewSchedule": "Ver Cronograma",
  "tripView.countdown.days": "Dias",
  "tripView.countdown.hours": "Horas",
  "tripView.countdown.min": "Min",
  "tripView.countdown.sec": "Seg",
  "tripView.schedule": "Cronograma",
  "tripView.checklist": "Checklist",
  "tripView.checklistSubtitle": "Confira se tem tudo na mala.",
  "tripView.checklistProgress": "{checked} de {total} na mala",
  "tripView.costs": "Custos",
  "tripView.costsSubtitle": "Custos estimados para esta viagem.",
  "tripView.totalPerPerson": "Total por pessoa",
  "tripView.perPerson": "/ pessoa",

  "editor.settings": "Configurações",
  "editor.title": "Título",
  "editor.destination": "Destino",
  "editor.startDate": "Data de início",
  "editor.endDate": "Data de término",
  "editor.sections": "Seções",
  "editor.schedule": "Cronograma",
  "editor.checklist": "Checklist",
  "editor.costs": "Custos",
  "editor.share": "Compartilhar",
  "editor.copyLink": "Copiar Link",
  "editor.copied": "Copiado!",
  "editor.deleteTrip": "Excluir Viagem",
  "editor.deleteConfirm": "Tem certeza que deseja excluir esta viagem? Isso não pode ser desfeito.",
  "editor.addDay": "Adicionar Dia",
  "editor.addActivity": "Adicionar Atividade",
  "editor.addItem": "Adicionar Item",
  "editor.addCost": "Adicionar Custo",
  "editor.noItems": "Nenhum item ainda. Adicione um acima.",
  "editor.total": "Total",

  "common.maps": "Mapa",
  "common.language": "Idioma",
  "common.english": "English",
  "common.portuguese": "Português"
}
```

**Step 5: Commit**

```bash
git add lib/i18n/
git commit -m "feat: add i18n config, dictionary loader, and translation files (en + pt-BR)"
```

---

### Task 2: Create language context for client components

**Files:**
- Create: `lib/i18n/context.tsx`

**Step 1: Create `lib/i18n/context.tsx`**

```tsx
"use client";

import { createContext, useContext } from "react";
import type { Locale } from "./config";
import type { Dictionary } from "./get-dictionary";

interface LanguageContextValue {
  locale: Locale;
  t: (key: string, params?: Record<string, string>) => string;
  dictionary: Dictionary;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "pt-BR",
  t: (key) => key,
  dictionary: {} as Dictionary,
});

export function LanguageProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: React.ReactNode;
}) {
  const t = (key: string, params?: Record<string, string>) => {
    let value = (dictionary as Record<string, string>)[key] ?? key;
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        value = value.replace(`{${k}}`, v);
      });
    }
    return value;
  };

  return (
    <LanguageContext.Provider value={{ locale, t, dictionary }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useTranslation = () => useContext(LanguageContext);
```

**Step 2: Commit**

```bash
git add lib/i18n/context.tsx
git commit -m "feat: add LanguageProvider context and useTranslation hook"
```

---

### Task 3: Restructure routes — move public pages under `[locale]/`

This is the biggest structural change. Move public pages into `app/[locale]/` and authenticated pages into `app/(app)/`.

**Files:**
- Create: `app/[locale]/layout.tsx`
- Move: `app/page.tsx` → `app/[locale]/page.tsx`
- Move: `app/login/page.tsx` → `app/[locale]/login/page.tsx`
- Move: `app/pricing/page.tsx` → `app/[locale]/pricing/page.tsx`
- Move: `app/t/[slug]/page.tsx` → `app/[locale]/t/[slug]/page.tsx`
- Create: `app/(app)/layout.tsx`
- Move: `app/dashboard/page.tsx` → `app/(app)/dashboard/page.tsx`
- Move: `app/trips/new/page.tsx` → `app/(app)/trips/new/page.tsx`
- Move: `app/trips/[id]/edit/page.tsx` → `app/(app)/trips/[id]/edit/page.tsx`
- Keep: `app/layout.tsx` (root — modify to remove hardcoded `lang`)
- Keep: `app/auth/` (route handlers — no change)
- Keep: `app/not-found.tsx`

**Step 1: Create directory structure**

```bash
mkdir -p app/\[locale\]/login
mkdir -p app/\[locale\]/pricing
mkdir -p app/\[locale\]/t/\[slug\]
mkdir -p app/\(app\)/dashboard
mkdir -p app/\(app\)/trips/new
mkdir -p app/\(app\)/trips/\[id\]/edit
```

**Step 2: Create `app/[locale]/layout.tsx`**

This layout validates the locale segment, sets the `lang` attribute, and wraps children with the `LanguageProvider`.

```tsx
import { notFound } from "next/navigation";
import { locales, type Locale, isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { LanguageProvider } from "@/lib/i18n/context";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dictionary = await getDictionary(locale);

  return (
    <LanguageProvider locale={locale} dictionary={dictionary}>
      {children}
    </LanguageProvider>
  );
}
```

**Step 3: Move `app/page.tsx` → `app/[locale]/page.tsx`**

Move the file. Update to use dictionary keys instead of hardcoded strings. The page is a server component, so it receives `params.locale` and calls `getDictionary()` directly.

Replace all hardcoded English strings with `t['key']` lookups. Also update internal `<Link>` hrefs to include `/${locale}/` prefix (e.g., `href="/login"` → `href={/${locale}/login}`).

**Step 4: Move `app/login/page.tsx` → `app/[locale]/login/page.tsx`**

This is a client component (`"use client"`). It gets translations from `useTranslation()` (provided by the locale layout's `LanguageProvider`). Update hardcoded strings and Link hrefs.

**Step 5: Move `app/pricing/page.tsx` → `app/[locale]/pricing/page.tsx`**

Server component. Use `getDictionary(locale)` and replace all strings. Update Link hrefs to include locale prefix.

**Step 6: Move `app/t/[slug]/page.tsx` → `app/[locale]/t/[slug]/page.tsx`**

Server component. Now receives both `locale` and `slug` from params. Pass dictionary/locale to view components as props. Update the footer text and metadata strings.

**Step 7: Create `app/(app)/layout.tsx`**

This layout reads the user's language preference from their profile and wraps with `LanguageProvider`.

```tsx
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { LanguageProvider } from "@/lib/i18n/context";
import { defaultLocale, type Locale, isValidLocale } from "@/lib/i18n/config";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let locale: Locale = defaultLocale;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("language")
      .eq("id", user.id)
      .single();
    if (profile?.language && isValidLocale(profile.language)) {
      locale = profile.language;
    }
  }

  const dictionary = await getDictionary(locale);

  return (
    <LanguageProvider locale={locale} dictionary={dictionary}>
      {children}
    </LanguageProvider>
  );
}
```

**Step 8: Move dashboard and trip pages**

- Move `app/dashboard/page.tsx` → `app/(app)/dashboard/page.tsx`
- Move `app/trips/new/page.tsx` → `app/(app)/trips/new/page.tsx`
- Move `app/trips/[id]/edit/page.tsx` → `app/(app)/trips/[id]/edit/page.tsx`

These pages don't change structurally yet (string replacement is a later task). The route group `(app)` is invisible in the URL — paths remain `/dashboard`, `/trips/new`, etc.

**Step 9: Update root `app/layout.tsx`**

Remove hardcoded `lang="en"`. The locale layout or middleware will handle it. For the root layout, use a neutral default or omit:

```tsx
// Change line 38 from:
<html lang="en" className={`${playfairDisplay.variable} ${dmSans.variable}`}>
// To:
<html className={`${playfairDisplay.variable} ${dmSans.variable}`}>
```

Note: The `lang` attribute will be set dynamically. For public pages, the `[locale]/layout.tsx` can set it via a `<script>` or the middleware can set a cookie. For the simplest approach, we keep `lang` on `<html>` driven by a data attribute or cookie that the root layout reads. However, since the root layout is shared and rendered once, the cleanest approach is:

- Root layout: no `lang` attribute
- Each page/layout responsible for setting `document.documentElement.lang` via metadata or a client script

Alternative (simpler): Pass `lang` from `[locale]/layout.tsx` up. But since `<html>` is in the root layout, the locale layout can't modify it. The pragmatic solution is to read a cookie in the root layout:

```tsx
import { cookies } from "next/headers";
import { defaultLocale } from "@/lib/i18n/config";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const lang = cookieStore.get("locale")?.value || defaultLocale;

  return (
    <html lang={lang} className={`${playfairDisplay.variable} ${dmSans.variable}`}>
      ...
    </html>
  );
}
```

The middleware will set this cookie (see Task 4).

**Step 10: Clean up old directories**

Remove the now-empty old directories:
- `app/login/` (moved to `app/[locale]/login/`)
- `app/pricing/` (moved to `app/[locale]/pricing/`)
- `app/t/` (moved to `app/[locale]/t/`)
- `app/dashboard/` (moved to `app/(app)/dashboard/`)
- `app/trips/` (moved to `app/(app)/trips/`)

**Step 11: Commit**

```bash
git add -A
git commit -m "feat: restructure routes for i18n — [locale]/ for public, (app)/ for authenticated"
```

---

### Task 4: Update middleware for locale detection and routing

**Files:**
- Modify: `middleware.ts`
- Modify: `lib/supabase/middleware.ts`

**Step 1: Update `middleware.ts`**

Add locale detection before the Supabase session update. The middleware needs to:

1. Skip locale handling for `auth/`, `_next/`, static files, and `(app)/` routes (dashboard, trips)
2. Check if path already has a valid locale prefix → pass through
3. If bare public route → detect locale from cookie, then `Accept-Language`, then default → redirect

```ts
import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { locales, defaultLocale, isValidLocale } from "@/lib/i18n/config";

const PUBLIC_LOCALE_ROUTES = ["/login", "/pricing", "/t/"];

function getPathnameLocale(pathname: string): string | null {
  const segment = pathname.split("/")[1];
  return isValidLocale(segment) ? segment : null;
}

function negotiateLocale(request: NextRequest): string {
  // 1. Check cookie
  const cookieLocale = request.cookies.get("locale")?.value;
  if (cookieLocale && isValidLocale(cookieLocale)) return cookieLocale;

  // 2. Check Accept-Language header
  const acceptLang = request.headers.get("accept-language") || "";
  if (/pt/i.test(acceptLang)) return "pt-BR";
  if (/en/i.test(acceptLang)) return "en";

  return defaultLocale;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip locale handling for auth routes and authenticated app routes
  if (
    pathname.startsWith("/auth/") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/trips")
  ) {
    return await updateSession(request);
  }

  // Check if path already has a locale prefix
  const pathnameLocale = getPathnameLocale(pathname);

  if (pathnameLocale) {
    // Set locale cookie for future visits
    const response = await updateSession(request);
    response.cookies.set("locale", pathnameLocale, { path: "/", maxAge: 60 * 60 * 24 * 365 });
    return response;
  }

  // Bare root "/" or public route without locale → redirect to locale-prefixed version
  const isPublicRoute =
    pathname === "/" ||
    PUBLIC_LOCALE_ROUTES.some((route) => pathname.startsWith(route));

  if (isPublicRoute) {
    const locale = negotiateLocale(request);
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    const response = NextResponse.redirect(url);
    response.cookies.set("locale", locale, { path: "/", maxAge: 60 * 60 * 24 * 365 });
    return response;
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

**Step 2: Update `lib/supabase/middleware.ts`**

The auth redirect paths need to be locale-aware. When redirecting unauthenticated users to `/login`, we should redirect to `/{locale}/login`. When redirecting logged-in users from `/` to `/dashboard`, we keep `/dashboard` (no locale prefix).

Update the `updateSession` function:

- Line 41: Change `url.pathname = "/login"` → read locale from cookie or negotiate, then `url.pathname = /${locale}/login`
- Lines 45-47: The `isRoot` and `isAuthRedirect` checks need to account for locale-prefixed paths like `/en`, `/pt-BR`, `/en/login`, `/pt-BR/login`

```ts
// Updated protected route redirect (line 38-42):
if (isProtected && !user) {
  const url = request.nextUrl.clone();
  const locale = request.cookies.get("locale")?.value || "pt-BR";
  url.pathname = `/${locale}/login`;
  return NextResponse.redirect(url);
}

// Updated auth redirect paths (lines 44-53):
// Check if path is a locale root or locale/login
const pathWithoutLocale = request.nextUrl.pathname.replace(/^\/(en|pt-BR)/, "");
const isAuthRedirect = pathWithoutLocale === "/login" || pathWithoutLocale === "";
const isRoot = request.nextUrl.pathname === "/";

if ((isAuthRedirect || isRoot) && user) {
  const url = request.nextUrl.clone();
  url.pathname = "/dashboard";
  return NextResponse.redirect(url);
}
```

**Step 3: Verify the build compiles**

```bash
npm run build
```

**Step 4: Commit**

```bash
git add middleware.ts lib/supabase/middleware.ts
git commit -m "feat: add locale detection and routing to middleware"
```

---

### Task 5: Add `language` column to profiles

**Files:**
- Create: `supabase/migrations/002_add_profile_language.sql`
- Modify: `lib/types/database.ts` (add `language` field to `Profile`)

**Step 1: Create migration**

```sql
ALTER TABLE public.profiles
  ADD COLUMN language text NOT NULL DEFAULT 'pt-BR'
  CHECK (language IN ('pt-BR', 'en'));
```

**Step 2: Update `lib/types/database.ts`**

Add `language` to the `Profile` interface (after line 5):

```ts
export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  plan: "free" | "pro";
  language: "pt-BR" | "en";
  created_at: string;
}
```

**Step 3: Commit**

```bash
git add supabase/migrations/002_add_profile_language.sql lib/types/database.ts
git commit -m "feat: add language column to profiles table"
```

---

### Task 6: Translate public pages — landing page

**Files:**
- Modify: `app/[locale]/page.tsx`

**Step 1: Update the landing page to use dictionary**

The page is a server component. It receives `params.locale`, calls `getDictionary()`, and replaces all hardcoded strings with dictionary lookups.

Key changes:
- Import `getDictionary` and `Locale`
- Add `params` prop: `{ params: Promise<{ locale: string }> }`
- Call `const dict = await getDictionary(locale)` and create `const t = (key: string) => (dict as Record<string, string>)[key] ?? key`
- Replace every string: `"Pricing"` → `{t("nav.pricing")}`, etc.
- Update all `<Link href="/...">` to `<Link href={/${locale}/...}>`
- The `features` array should read from the dictionary

**Step 2: Verify the build**

```bash
npm run build
```

**Step 3: Commit**

```bash
git add app/\[locale\]/page.tsx
git commit -m "feat: translate landing page with i18n dictionary"
```

---

### Task 7: Translate public pages — login and pricing

**Files:**
- Modify: `app/[locale]/login/page.tsx`
- Modify: `app/[locale]/pricing/page.tsx`

**Step 1: Update login page**

Client component — uses `useTranslation()` hook from context. Replace hardcoded strings. Update Link hrefs to include locale (get locale from `useTranslation().locale`).

**Step 2: Update pricing page**

Server component — receives `params.locale`, uses `getDictionary()`. Replace all strings. Update Link hrefs.

**Step 3: Build and verify**

```bash
npm run build
```

**Step 4: Commit**

```bash
git add app/\[locale\]/login/page.tsx app/\[locale\]/pricing/page.tsx
git commit -m "feat: translate login and pricing pages"
```

---

### Task 8: Translate public trip view page and components

**Files:**
- Modify: `app/[locale]/t/[slug]/page.tsx`
- Modify: `components/trip-view/HeroSectionView.tsx`
- Modify: `components/trip-view/ScheduleSectionView.tsx`
- Modify: `components/trip-view/ChecklistSectionView.tsx`
- Modify: `components/trip-view/CostSectionView.tsx`

**Step 1: Update the public trip page**

Now receives both `locale` and `slug` from params. Loads dictionary. Passes dictionary/locale as props to view components. Updates metadata strings and footer text.

**Step 2: Update view components**

Each view component gets a `dictionary` (or individual translated strings) prop. Replace hardcoded UI chrome strings (section headings, subtitles, button text, "per person" label) with dictionary lookups. Trip content (titles, descriptions, locations) stays from the database — not translated.

For client components (`HeroSectionView`, `ChecklistSectionView`): accept dictionary as prop OR use `useTranslation()` from context.

**Step 3: Build and verify**

```bash
npm run build
```

**Step 4: Commit**

```bash
git add app/\[locale\]/t/ components/trip-view/
git commit -m "feat: translate public trip view and components"
```

---

### Task 9: Translate authenticated pages

**Files:**
- Modify: `app/(app)/dashboard/page.tsx`
- Modify: `app/(app)/trips/new/page.tsx`
- Modify: `app/(app)/trips/[id]/edit/page.tsx`
- Modify: `components/DashboardHeader.tsx`
- Modify: `components/TripCard.tsx`
- Modify: `components/trip-editor/TripEditorSidebar.tsx`
- Modify: `components/trip-editor/ScheduleEditor.tsx`
- Modify: `components/trip-editor/ChecklistEditor.tsx`
- Modify: `components/trip-editor/CostEditor.tsx`

**Step 1: Update dashboard page**

Server component. Uses `getDictionary()` with the locale from the `(app)` layout context, or alternatively uses `useTranslation()` in a wrapper. Since the `(app)/layout.tsx` already provides `LanguageProvider`, server components inside can call `getDictionary()` directly by reading the profile language.

Simplest pattern for server components in `(app)/`: create a helper that reads the profile language:

```ts
// lib/i18n/get-user-locale.ts
import { createClient } from "@/lib/supabase/server";
import { defaultLocale, isValidLocale, type Locale } from "./config";

export async function getUserLocale(): Promise<Locale> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return defaultLocale;

  const { data: profile } = await supabase
    .from("profiles")
    .select("language")
    .eq("id", user.id)
    .single();

  if (profile?.language && isValidLocale(profile.language)) {
    return profile.language;
  }
  return defaultLocale;
}
```

Then in each server page:
```ts
const locale = await getUserLocale();
const dict = await getDictionary(locale);
const t = (key: string) => (dict as Record<string, string>)[key] ?? key;
```

Replace all hardcoded strings in dashboard, trips/new, trips/[id]/edit.

**Step 2: Update DashboardHeader**

Server component. Add dictionary lookup. Replace "New Trip", display name label, etc.

**Step 3: Update TripCard**

Server component. Replace "No dates set", "Share" text.

**Step 4: Update editor components**

Client components — use `useTranslation()` hook. Replace all hardcoded labels: "Settings", "Title", "Destination", "Add Day", "Add Activity", "Copy Share Link", "Delete Trip", etc.

**Step 5: Build and verify**

```bash
npm run build
```

**Step 6: Commit**

```bash
git add app/\(app\)/ components/DashboardHeader.tsx components/TripCard.tsx components/trip-editor/
git commit -m "feat: translate authenticated pages and editor components"
```

---

### Task 10: Add language switcher

**Files:**
- Create: `lib/actions/profile.ts` (or add to existing)
- Modify: `components/DashboardHeader.tsx` — add language dropdown
- Modify: `app/[locale]/page.tsx` — add locale switcher links in nav/footer

**Step 1: Create server action for updating language**

```ts
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { Locale } from "@/lib/i18n/config";

export async function updateLanguage(language: Locale) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("profiles")
    .update({ language })
    .eq("id", user.id);

  revalidatePath("/", "layout");
}
```

**Step 2: Add language switcher to DashboardHeader**

A small dropdown or toggle button that calls `updateLanguage()`. Show current language flag/code, offer the other option.

**Step 3: Add locale switcher to public pages**

In the landing page nav and footer, add links to switch locale:
- If on `/en/...`, show a link to `/pt-BR/...`
- If on `/pt-BR/...`, show a link to `/en/...`

Simple implementation: a link component that swaps the locale segment.

**Step 4: Build and verify**

```bash
npm run build
```

**Step 5: Manual test**

- Visit `/` — should redirect to `/pt-BR` or `/en` based on browser
- Visit `/en` — English landing page
- Visit `/pt-BR` — Portuguese landing page
- Click locale switcher — navigates to other locale
- Login → dashboard uses profile language
- Change language in dashboard → UI updates

**Step 6: Commit**

```bash
git add lib/actions/profile.ts components/DashboardHeader.tsx app/\[locale\]/
git commit -m "feat: add language switcher for public and authenticated pages"
```

---

### Task 11: Final verification and cleanup

**Step 1: Full build**

```bash
npm run build
```

Expected: All routes compile, no errors.

**Step 2: Check all routes generate**

Verify the build output shows locale-prefixed routes:
- `/en` and `/pt-BR` (static)
- `/en/login` and `/pt-BR/login` (static)
- `/en/pricing` and `/pt-BR/pricing` (static)
- `/en/t/[slug]` and `/pt-BR/t/[slug]` (dynamic)
- `/dashboard` (dynamic, no locale prefix)
- `/trips/new` (dynamic)
- `/trips/[id]/edit` (dynamic)

**Step 3: Remove any orphaned files**

Check that old route files (`app/page.tsx` at root, `app/login/`, `app/pricing/`, `app/t/`, `app/dashboard/`, `app/trips/`) have been properly moved and old locations deleted.

**Step 4: Commit any cleanup**

```bash
git add -A
git commit -m "chore: final i18n cleanup and verification"
```
