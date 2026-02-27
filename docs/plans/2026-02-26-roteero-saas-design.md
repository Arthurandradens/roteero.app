# Roteero.app — SaaS Design Document

**Date**: 2026-02-26
**Status**: Approved

## Overview

Transform the static Floripa Bound trip site into **roteero.app**, a freemium SaaS where users create trip itineraries and share them with friends via public links. The current site's visual design becomes the template for public trip views.

## Business Model

- **Free tier**: Create trips, manage schedule/costs/checklist, share via public link (view-only). No collaboration.
- **Pro tier** (future): Invite friends to join trips, collaborative cost splitting per person, and other collaborative features.
- Payments not in MVP — `plan` column in profiles is manually set. Stripe integration later.

## Tech Stack

| Concern | Decision |
|---|---|
| Framework | Next.js 15 App Router |
| Database | Supabase Postgres |
| Auth | Supabase Auth (Google + GitHub social login) |
| Client | `@supabase/supabase-js` + `@supabase/ssr` |
| UI | shadcn/ui + existing custom Tailwind tokens |
| Styling | Tailwind CSS with `sand/ocean/coral/palm` palette |
| Hosting | Vercel |

## Database Schema

### profiles
Extends Supabase auth. Auto-created via Postgres trigger on first login.

| Column | Type | Notes |
|---|---|---|
| id | uuid (FK auth.users) | PK |
| display_name | text | |
| avatar_url | text | |
| plan | text | `'free'` or `'pro'`, default `'free'` |
| created_at | timestamptz | |

### trips

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| owner_id | uuid (FK profiles) | |
| title | text | |
| destination | text | |
| start_date | date | |
| end_date | date | |
| share_slug | text | Unique, for `/t/{slug}` |
| is_public | boolean | Default `true` |
| cover_image_url | text | Nullable |
| created_at | timestamptz | |

### trip_members (future use — schema exists from day 1)

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| trip_id | uuid (FK trips) | |
| user_id | uuid (FK profiles) | |
| role | text | `'viewer'`, `'editor'`, `'admin'` |
| invited_at | timestamptz | |
| accepted_at | timestamptz | Nullable |

### trip_sections

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| trip_id | uuid (FK trips) | |
| type | text | `'schedule'`, `'checklist'`, `'cost'` |
| enabled | boolean | Default `true` |
| position | integer | For ordering |

### trip_days

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| trip_id | uuid (FK trips) | |
| date | date | |
| label | text | e.g., "Day 1 — Arrival" |
| position | integer | |

### activities

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| day_id | uuid (FK trip_days) | |
| time | text | HH:MM format |
| title | text | |
| location | text | |
| description | text | |
| maps_query | text | URL-encoded for Google Maps |
| position | integer | |

### checklist_items

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| trip_id | uuid (FK trips) | |
| label | text | |
| emoji | text | |
| position | integer | |

### cost_items

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| trip_id | uuid (FK trips) | |
| label | text | |
| amount | numeric | |
| currency | text | Default `'BRL'` |
| per_person | boolean | Default `true` |
| position | integer | |

## App Routes

```
/                        Landing page (marketing)
/login                   Social login (Google/GitHub)
/dashboard               Your trips list (protected)
/trips/new               Create a new trip (protected)
/trips/[id]/edit         Edit trip (protected)
/t/[slug]                Public shared trip view (no auth)
/pricing                 Free vs Pro comparison
```

- Logged-in users hitting `/` redirect to `/dashboard`
- `/t/[slug]` reuses the current visual template (hero + enabled sections) as read-only view

## Auth & Authorization

**Auth flow**:
- Supabase Auth with Google and GitHub providers
- On first login, a Postgres trigger auto-creates a `profiles` row with `plan: 'free'`
- Next.js middleware checks auth on protected routes and redirects to `/login`

**RLS policies**:
- Trips: Owner can CRUD. Anyone can SELECT where `is_public = true`
- Sub-tables (days, activities, costs, checklist): Inherit access via owner check on parent trip
- `trip_members`: Schema exists, RLS policies dormant until collab feature ships

## Trip Editor (`/trips/[id]/edit`)

**Layout**: Sidebar + main content area

- **Sidebar**: Trip settings (title, destination, dates, cover image), section toggles (enable/disable schedule/checklist/costs), share link button
- **Main area**: Tabbed or scrollable view of enabled sections

**Section editors**:
- **Schedule**: Add/remove days (auto-generated from date range). Each day has add/remove activities with time, title, location, description, maps query.
- **Costs**: Add/remove line items (label, amount, currency, per-person toggle). Auto-calculated total.
- **Checklist**: Add/remove items with label and emoji.

## Public View (`/t/[slug]`)

Reuses the current site's visual design:
- Hero section with trip title, destination, dates, countdown timer
- Enabled sections rendered read-only (schedule, checklist, costs)
- Same fonts (Playfair Display + DM Sans), color tokens, animations

## What Stays from Current Site

- Visual design language (fonts, colors, section layout, animations)
- shadcn/ui component library
- Trip view template → becomes `/t/[slug]`
- Tailwind config with custom tokens

## What Changes

- Hardcoded data → Supabase database
- Single page → multi-page app with auth and dashboard
- Static components → editable forms for trip management
- Brand: Floripa Bound → roteero.app
