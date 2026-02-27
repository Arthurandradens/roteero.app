# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Static trip-planning app for a group trip to Florianopolis, Brazil (Aug 8-15, 2026). Built with Next.js App Router. No backend, no auth — all data (itinerary, costs, participants, checklist) is hardcoded inline in component files.

## Commands

```sh
npm run dev          # Dev server on localhost:3000
npm run build        # Production build
npm run start        # Serve production build
npm run lint         # ESLint (next lint)
```

## Architecture

- **Next.js App Router**: `app/layout.tsx` (root layout with fonts, metadata, providers) → `app/page.tsx` (home page)
- **Home page** composes four section components vertically: `HeroSection`, `ScheduleSection`, `ChecklistSection`, `CostSection` (all in `components/`)
- **Server vs Client components**: `ScheduleSection` and `CostSection` are server components. `HeroSection` and `ChecklistSection` use `"use client"` (interactive state)
- **shadcn/ui** primitives live in `components/ui/`; configured via `components.json` with `rsc: true`
- **Path alias**: `@/` maps to project root (configured in tsconfig and Next.js)
- **Fonts**: Playfair Display and DM Sans loaded via `next/font/google` in `app/layout.tsx`

## Styling

- Tailwind CSS with custom color tokens (`sand`, `ocean`, `coral`, `palm`) defined as CSS variables in `app/globals.css`
- Dark mode via `class` strategy
- Theme config in `tailwind.config.ts`

## Key Patterns

- All trip data (schedule, costs, participants) is defined as inline TypeScript arrays within component files — no external data layer
- Google Maps links constructed from `mapsQuery` strings in the schedule data
- `useCountdown` hook defined inline in `HeroSection.tsx`
