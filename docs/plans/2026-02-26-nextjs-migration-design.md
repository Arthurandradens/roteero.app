# Next.js Migration Design

**Date**: 2026-02-26
**Goal**: Migrate from Vite+React SPA to Next.js App Router for future-proofing (API routes, auth, database support)

## Approach

Fresh Next.js project scaffold, move existing components in. Clean foundation with no Vite remnants.

## Structure

```
floripa-bound/
├── app/
│   ├── layout.tsx          # Root layout (fonts, metadata, providers)
│   ├── page.tsx            # Home page (replaces src/pages/Index.tsx)
│   ├── not-found.tsx       # 404 page
│   └── globals.css         # Tailwind + CSS custom properties
├── components/
│   ├── HeroSection.tsx     # "use client" (countdown timer state)
│   ├── ScheduleSection.tsx # Server component (static data)
│   ├── ChecklistSection.tsx # "use client" (interactive checklist state)
│   ├── CostSection.tsx     # Server component (static data)
│   ├── NavLink.tsx
│   └── ui/                 # shadcn/ui components
├── lib/
│   └── utils.ts
├── hooks/
│   ├── use-mobile.tsx
│   └── use-toast.ts
├── public/
├── next.config.ts
├── tailwind.config.ts
├── components.json
└── package.json
```

## Key Decisions

- **No `src/` directory** — standard Next.js App Router convention
- **Server vs Client**: `ScheduleSection` and `CostSection` as server components; `HeroSection` and `ChecklistSection` as client components (`"use client"`)
- **Fonts**: `next/font/google` for Playfair Display and DM Sans (replaces `<link>` tags)
- **Metadata**: Next.js `metadata` export in `layout.tsx` replaces `index.html` `<head>`
- **Routing**: File-based routing replaces react-router-dom
- **Path alias**: `@/` points to project root
- **Package manager**: npm (remove `bun.lockb`)

## Removals

- Vite config (`vite.config.ts`, `vitest.config.ts`)
- `src/main.tsx`, `src/App.tsx`, `src/App.css`, `src/vite-env.d.ts`
- `index.html`
- `react-router-dom` dependency
- `postcss.config.js` (Next.js has built-in PostCSS)
- Lovable-specific: `lovable-tagger` dev dependency

## What Stays

- All visual components and markup/styling
- Tailwind config with custom color tokens (sand, ocean, coral, palm)
- shadcn/ui component library
- All hardcoded trip data
