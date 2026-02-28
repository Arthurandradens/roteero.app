# Plans Table Design

## Context

The `profiles.plan` column is a simple text field (`'free'` | `'pro'`). We need a proper table structure to support Stripe recurring subscriptions (monthly/yearly), flexible feature gating (boolean + numeric limits), and easy addition of new plans or features without schema changes.

## Decisions

- **Billing model**: Recurring subscriptions (monthly + annual)
- **Tiers**: Free + Pro (2 tiers, but schema supports N)
- **Feature limits**: Both boolean gates and numeric limits
- **Management**: Supabase dashboard (no admin UI)
- **Approach**: Separate tables for plans, prices, and features

## Database Schema

### `plans` table

| Column | Type | Description |
|--------|------|-------------|
| `id` | `uuid` PK, default `gen_random_uuid()` | Internal ID |
| `name` | `text NOT NULL UNIQUE` | Machine-readable slug: `'free'`, `'pro'` |
| `display_name` | `text NOT NULL` | User-facing name |
| `description` | `text` | Short description for pricing page |
| `stripe_product_id` | `text UNIQUE` | Stripe Product ID (null for free) |
| `is_active` | `boolean NOT NULL DEFAULT true` | Soft-delete/hide |
| `sort_order` | `int NOT NULL DEFAULT 0` | Display order |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | |

### `plan_prices` table

| Column | Type | Description |
|--------|------|-------------|
| `id` | `uuid` PK, default `gen_random_uuid()` | Internal ID |
| `plan_id` | `uuid FK → plans.id ON DELETE CASCADE` | Which plan |
| `stripe_price_id` | `text UNIQUE` | Stripe Price ID |
| `interval` | `text NOT NULL CHECK (interval IN ('month', 'year'))` | Billing interval |
| `amount` | `integer NOT NULL` | Price in cents |
| `currency` | `text NOT NULL DEFAULT 'brl'` | Currency code |
| `is_active` | `boolean NOT NULL DEFAULT true` | |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | |

### `plan_features` table

| Column | Type | Description |
|--------|------|-------------|
| `id` | `uuid` PK, default `gen_random_uuid()` | Internal ID |
| `plan_id` | `uuid FK → plans.id ON DELETE CASCADE` | Which plan |
| `feature_key` | `text NOT NULL` | e.g., `'ai_generation'`, `'max_trips'` |
| `value` | `text NOT NULL` | `'true'`/`'false'` for booleans, `'10'`/`'unlimited'` for limits |
| UNIQUE | `(plan_id, feature_key)` | One value per feature per plan |

### Changes to `profiles` table

| Column | Change | Description |
|--------|--------|-------------|
| `plan` | **DROP** | Remove old text column |
| `plan_id` | **ADD** `uuid FK → plans.id` | Reference to current plan |
| `stripe_customer_id` | **ADD** `text UNIQUE` | Stripe Customer ID |
| `stripe_subscription_id` | **ADD** `text UNIQUE` | Active Stripe Subscription ID |
| `subscription_status` | **ADD** `text` | Stripe status: `active`, `canceled`, `past_due`, etc. |
| `current_period_end` | **ADD** `timestamptz` | When current billing period ends |

## TypeScript Types

Update `lib/types/database.ts`:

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
  stripe_price_id: string;
  interval: 'month' | 'year';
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

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  plan_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: string | null;
  current_period_end: string | null;
  language: 'pt-BR' | 'en';
  created_at: string;
}
```

## Feature Check Helpers

```typescript
async function hasFeature(userId: string, featureKey: string): Promise<boolean>
async function getFeatureLimit(userId: string, featureKey: string): Promise<number | 'unlimited'>
```

These replace the current `profile?.plan !== 'pro'` checks with flexible queries against `plan_features`.

## Migration Strategy

1. Create `plans`, `plan_prices`, `plan_features` tables
2. Seed free and pro plans with initial features
3. Add `plan_id`, Stripe columns to `profiles`
4. Backfill `plan_id` from existing `plan` text column
5. Drop old `plan` column and CHECK constraint
6. Update RLS policies for new tables
7. Update TypeScript types and feature-gating code

## Seed Data

### Plans
- `free`: Free tier, no Stripe product
- `pro`: Pro tier, Stripe product (to be created)

### Plan Prices (Pro only)
- Monthly: e.g., R$19.90/month
- Annual: e.g., R$199.00/year

### Plan Features
| Feature Key | Free | Pro |
|-------------|------|-----|
| `ai_generation` | `false` | `true` |
| `collaboration` | `false` | `true` |
| `max_trips` | `5` | `unlimited` |
| `cost_splitting` | `false` | `true` |
| `themes` | `false` | `true` |
| `export` | `false` | `true` |
