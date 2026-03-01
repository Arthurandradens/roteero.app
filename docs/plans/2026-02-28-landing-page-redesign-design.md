# Landing Page Redesign — Design Document

**Date:** 2026-02-28
**Status:** Approved

## Overview

Redesign the landing page to tell a narrative story of the trip planning journey (Create → Plan → Share → Go), showcasing all major features. Add an inline pricing section with 3 tiers (Discover/Explorer/Nomad) and monthly/annual billing toggle. Remove the separate `/pricing` page.

## Page Structure

```
Nav (pricing link → #pricing anchor)
Hero (existing, refined)
Step 1: Create — AI generation, trip wizard
Step 2: Plan — schedule, checklist, cost tracking
Step 3: Share — collaboration, public links, permissions
Step 4: Go — mobile-ready, multilingual, maps
Pricing — 3 tiers, monthly/annual toggle
Bottom CTA (existing)
Footer (existing, pricing link → #pricing)
```

## Narrative Steps

Each step alternates layout (text-left/visual-right, then flipped). Each has:
- Numbered step indicator (01, 02, etc.)
- Vertical timeline connector between steps
- CSS scroll-based fade-in animations
- HTML/CSS visual mockups (not images)

### Step 1 — "Create" (ocean accent)
- Text left, visual right
- Features: AI trip generation, destination picker, trip wizard (vibe/pace/budget)
- Visual: Mockup of wizard UI with AI generating activities

### Step 2 — "Plan" (coral accent)
- Text right, visual left
- Features: Day-by-day schedules, packing checklists, cost tracking with per-person splitting
- Visual: Schedule timeline + cost breakdown + checklist mockup

### Step 3 — "Share" (palm accent)
- Text left, visual right
- Features: Real-time collaboration, email invitations, public shareable links, viewer/editor roles
- Visual: Collaboration UI with avatars, share link, invite interface

### Step 4 — "Go" (ocean gradient)
- Text right, visual left
- Features: Mobile-responsive views, multi-language (EN/PT-BR), Google Maps integration, synced data
- Visual: Mobile-sized mockup of trip view with language toggle and maps

## Pricing Section

### Tiers

| | Discover | Explorer | Nomad |
|---|---|---|---|
| **Price (USD)** | Free | $9.99/mo | $29.99/mo |
| **Price (BRL)** | Grátis | R$19,90/mo | R$39,90/mo |
| **Annual (USD)** | — | $7.99/mo ($95.90/yr) | $23.99/mo ($287.90/yr) |
| **Annual (BRL)** | — | R$15,90/mo (R$190,80/yr) | R$31,90/mo (R$382,80/yr) |
| Annual discount | — | 20% | 20% |

### Features by Tier

**Discover (Free):**
- Up to 3 trips
- Schedule, checklist & costs sections
- Share via public link
- Google Maps integration

**Explorer (Most Popular):**
- Everything in Discover
- Unlimited trips
- AI trip generation
- Invite collaborators
- Cost splitting per person

**Nomad:**
- Everything in Explorer
- Custom themes
- Export to PDF
- Priority support

### UI Details
- Monthly/annual toggle: pill-style switch with "Save 20%" badge
- Explorer card: visually elevated (border highlight, shadow), "Most Popular" badge
- Currency: USD by default, BRL for pt-BR locale
- CTA buttons: "Start free" / "Start exploring" / "Go nomad"

## Technical Details

- **i18n:** All new strings in both `en.json` and `pt-BR.json`
- **Pricing component:** Client component (`"use client"`) for monthly/annual toggle state
- **Pricing page:** Remove `/[locale]/pricing/page.tsx`, nav links scroll to `#pricing`
- **Visual mockups:** Built with HTML/CSS glass cards (like existing hero mockup)
- **Scroll animations:** CSS animations with Intersection Observer
- **No new dependencies required**
