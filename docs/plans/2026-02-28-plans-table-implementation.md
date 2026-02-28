# Plans Table Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the `profiles.plan` text column with proper `plans`, `plan_prices`, and `plan_features` tables, with Stripe-ready columns for recurring subscriptions.

**Architecture:** Three new tables (plans, plan_prices, plan_features) normalize plan data. The profiles table gets a FK to plans plus Stripe subscription columns. A helper module provides feature-checking utilities. Migration backfills existing users.

**Tech Stack:** Supabase Postgres (SQL migrations), TypeScript, Next.js App Router

---

### Task 1: Create SQL Migration for New Tables

**Files:**
- Create: `supabase/migrations/004_plans_tables.sql`

**Step 1: Write the migration SQL**

```sql
-- Plans table
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  display_name text not null,
  description text,
  stripe_product_id text unique,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.plans enable row level security;

create policy "Anyone can read active plans"
  on public.plans for select
  using (is_active = true);

-- Plan prices table
create table public.plan_prices (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid references public.plans(id) on delete cascade not null,
  stripe_price_id text unique,
  interval text not null check (interval in ('month', 'year')),
  amount integer not null,
  currency text not null default 'brl',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.plan_prices enable row level security;

create policy "Anyone can read active plan prices"
  on public.plan_prices for select
  using (is_active = true);

-- Plan features table
create table public.plan_features (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid references public.plans(id) on delete cascade not null,
  feature_key text not null,
  value text not null,
  unique(plan_id, feature_key)
);

alter table public.plan_features enable row level security;

create policy "Anyone can read plan features"
  on public.plan_features for select
  using (true);

-- Seed plans
insert into public.plans (name, display_name, description, sort_order) values
  ('free', 'Free', 'Perfect for solo travelers', 0),
  ('pro', 'Pro', 'For power travelers and groups', 1);

-- Seed plan features
insert into public.plan_features (plan_id, feature_key, value)
select p.id, f.feature_key, f.value
from public.plans p
cross join (values
  ('ai_generation', 'false'),
  ('collaboration', 'false'),
  ('max_trips', '5'),
  ('cost_splitting', 'false'),
  ('themes', 'false'),
  ('export', 'false')
) as f(feature_key, value)
where p.name = 'free';

insert into public.plan_features (plan_id, feature_key, value)
select p.id, f.feature_key, f.value
from public.plans p
cross join (values
  ('ai_generation', 'true'),
  ('collaboration', 'true'),
  ('max_trips', 'unlimited'),
  ('cost_splitting', 'true'),
  ('themes', 'true'),
  ('export', 'true')
) as f(feature_key, value)
where p.name = 'pro';

-- Alter profiles: add plan_id + Stripe columns
alter table public.profiles
  add column plan_id uuid references public.plans(id),
  add column stripe_customer_id text unique,
  add column stripe_subscription_id text unique,
  add column subscription_status text,
  add column current_period_end timestamptz;

-- Backfill plan_id from existing plan column
update public.profiles
set plan_id = (select id from public.plans where plans.name = profiles.plan);

-- Make plan_id NOT NULL after backfill
alter table public.profiles
  alter column plan_id set not null;

-- Update handle_new_user trigger to set plan_id to free plan
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name, avatar_url, plan_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', ''),
    (select id from public.plans where name = 'free')
  );
  return new;
end;
$$ language plpgsql security definer;

-- Drop old plan column
alter table public.profiles drop column plan;
```

**Step 2: Verify migration file exists and SQL is valid**

Run: `cat supabase/migrations/004_plans_tables.sql | head -5`
Expected: First lines of the migration

**Step 3: Commit**

```bash
git add supabase/migrations/004_plans_tables.sql
git commit -m "feat: add plans, plan_prices, plan_features tables migration"
```

---

### Task 2: Update TypeScript Types

**Files:**
- Modify: `lib/types/database.ts`

**Step 1: Add Plan, PlanPrice, PlanFeature interfaces and update Profile**

Replace the `Profile` interface (lines 1-8) and add new types after it:

```typescript
export interface Plan {
  id: string;
  name: string;
  display_name: string;
  description: string | null;
  stripe_product_id: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface PlanPrice {
  id: string;
  plan_id: string;
  stripe_price_id: string | null;
  interval: "month" | "year";
  amount: number;
  currency: string;
  is_active: boolean;
  created_at: string;
}

export interface PlanFeature {
  id: string;
  plan_id: string;
  feature_key: string;
  value: string;
}

export interface PlanWithPrices extends Plan {
  plan_prices: PlanPrice[];
  plan_features: PlanFeature[];
}

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  plan_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: string | null;
  current_period_end: string | null;
  language: "pt-BR" | "en";
  created_at: string;
}

export interface ProfileWithPlan extends Profile {
  plan: Plan;
}
```

**Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit 2>&1 | head -20`
Expected: Errors in files that reference `profile.plan` (expected — we fix those next)

**Step 3: Commit**

```bash
git add lib/types/database.ts
git commit -m "feat: add Plan, PlanPrice, PlanFeature types, update Profile"
```

---

### Task 3: Create Plan Helper Utilities

**Files:**
- Create: `lib/plans.ts`

**Step 1: Write the plan helper module**

```typescript
import { createClient } from "@/lib/supabase/server";

/**
 * Get the plan name for a user (e.g., 'free' or 'pro').
 * Returns 'free' if anything goes wrong.
 */
export async function getUserPlanName(userId: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("plan:plans(name)")
    .eq("id", userId)
    .single();

  return (data?.plan as { name: string } | null)?.name ?? "free";
}

/**
 * Check if a user has a boolean feature enabled.
 */
export async function hasFeature(userId: string, featureKey: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("plan_id")
    .eq("id", userId)
    .single();

  if (!data?.plan_id) return false;

  const { data: feature } = await supabase
    .from("plan_features")
    .select("value")
    .eq("plan_id", data.plan_id)
    .eq("feature_key", featureKey)
    .single();

  return feature?.value === "true";
}

/**
 * Get a numeric feature limit for a user.
 * Returns the number, or Infinity if 'unlimited', or 0 if not found.
 */
export async function getFeatureLimit(userId: string, featureKey: string): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("plan_id")
    .eq("id", userId)
    .single();

  if (!data?.plan_id) return 0;

  const { data: feature } = await supabase
    .from("plan_features")
    .select("value")
    .eq("plan_id", data.plan_id)
    .eq("feature_key", featureKey)
    .single();

  if (!feature) return 0;
  if (feature.value === "unlimited") return Infinity;
  return parseInt(feature.value, 10) || 0;
}
```

**Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit --strict lib/plans.ts 2>&1 | head -10`

**Step 3: Commit**

```bash
git add lib/plans.ts
git commit -m "feat: add plan helper utilities (getUserPlanName, hasFeature, getFeatureLimit)"
```

---

### Task 4: Update Trip Generation API Route

**Files:**
- Modify: `app/api/trips/generate/route.ts` (lines 28-37)

**Step 1: Replace plan check with hasFeature**

Change lines 28-37 from:
```typescript
    // Plan check
    const { data: profile } = await supabase
      .from("profiles")
      .select("plan")
      .eq("id", user.id)
      .single();

    if (profile?.plan !== "pro") {
      return NextResponse.json({ error: "Pro plan required" }, { status: 403 });
    }
```

To:
```typescript
    // Plan check
    const { hasFeature } = await import("@/lib/plans");
    const canGenerate = await hasFeature(user.id, "ai_generation");
    if (!canGenerate) {
      return NextResponse.json({ error: "Pro plan required" }, { status: 403 });
    }
```

**Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit 2>&1 | grep "route.ts"`
Expected: No errors

**Step 3: Commit**

```bash
git add app/api/trips/generate/route.ts
git commit -m "refactor: use hasFeature for AI generation plan check"
```

---

### Task 5: Update New Trip Page

**Files:**
- Modify: `app/(app)/trips/new/page.tsx` (lines 18-24)

**Step 1: Replace plan check with hasFeature**

Change lines 16-24 from:
```typescript
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user!.id)
    .single();

  const isPro = profile?.plan === "pro";
```

To:
```typescript
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { hasFeature } = await import("@/lib/plans");
  const isPro = await hasFeature(user!.id, "ai_generation");
```

Also remove the unused `createClient` import if it's no longer the only usage — but it's still needed for `auth.getUser()`, so keep it.

**Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit 2>&1 | grep "new/page.tsx"`
Expected: No errors

**Step 3: Commit**

```bash
git add "app/(app)/trips/new/page.tsx"
git commit -m "refactor: use hasFeature for trip wizard plan check"
```

---

### Task 6: Update Pricing Page to Load Plans from DB

**Files:**
- Modify: `app/[locale]/pricing/page.tsx`

**Step 1: Fetch plans from database instead of hardcoding**

Replace the entire component to query plans, prices, and features from the DB:

```typescript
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

// Feature keys to display, in order, with their i18n keys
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
```

**Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit 2>&1 | grep "pricing"`
Expected: No errors

**Step 3: Commit**

```bash
git add "app/[locale]/pricing/page.tsx"
git commit -m "refactor: load pricing page plans from database"
```

---

### Task 7: Run Migration on Supabase and Verify

**Step 1: Apply migration to Supabase**

Run: `npx supabase db push` (or apply via Supabase dashboard)

If using dashboard: copy the SQL from `supabase/migrations/004_plans_tables.sql` and run it in the SQL editor.

**Step 2: Verify tables exist**

Run in Supabase SQL editor:
```sql
select * from plans;
select * from plan_features;
select p.display_name, pf.feature_key, pf.value from plans p join plan_features pf on pf.plan_id = p.id order by p.sort_order, pf.feature_key;
select id, display_name, plan_id, stripe_customer_id from profiles limit 5;
```

**Step 3: Verify the app builds**

Run: `npm run build`
Expected: Build succeeds with no errors

**Step 4: Seed Pro plan prices (run in Supabase SQL editor)**

```sql
insert into public.plan_prices (plan_id, interval, amount, currency)
select id, 'month', 1990, 'brl' from public.plans where name = 'pro';

insert into public.plan_prices (plan_id, interval, amount, currency)
select id, 'year', 19900, 'brl' from public.plans where name = 'pro';
```

Adjust amounts as needed (1990 = R$19.90/month, 19900 = R$199.00/year).
