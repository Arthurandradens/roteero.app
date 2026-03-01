# Frontend Redesign Design

## Overview

Three interconnected improvements to the trip planning UI: visual trip cards, clean edit view with view/edit toggle, and style standardization.

## 1. Dashboard Trip Cards with Images

**Goal:** Add destination photos to trip cards for visual identity.

**Implementation:**
- Unsplash API integration to fetch landscape photos by destination query
- Store URL in existing `cover_image_url` field on trip creation (wizard)
- Card layout: top image (16:9 aspect ratio) with gradient overlay, info below
- `next/image` with `fill` + `object-cover` for optimization
- Fallback: ocean/coral gradient placeholder when no image or destination

**Card structure:**
```
┌─────────────────────────┐
│                         │
│   [destination photo]   │
│   ▓▓▓▓ gradient ▓▓▓▓▓▓  │
├─────────────────────────┤
│ Trip Title              │
│ 📍 Destination          │
│─────────────────────────│
│ 📅 Aug 8 – Aug 15      │
└─────────────────────────┘
```

## 2. Edit View — View/Edit Mode Per Section

**Goal:** Clean read-only view by default, toggle to edit per section.

**View Mode (default):**
- Clean presentation matching the public trip page aesthetic
- Schedule: timeline with time badges, titles, locations as formatted text
- Checklist: emoji + label list
- Costs: table layout with right-aligned amounts, total footer
- Pencil icon button in section header to enter edit mode
- Viewers never see edit buttons

**Edit Mode (toggled per section):**
- Subtle ocean-colored border highlight on active section
- Consistent input styling (all h-10, proper spacing)
- "Done" button in section header to exit edit mode
- Saves on blur (existing pattern preserved)

**State management:** `useState` per section storing `editingSection: string | null` or a Set of editing section IDs.

## 3. Style Standardization

### Design Tokens
| Token | Value | Usage |
|-------|-------|-------|
| Input height | h-10 | All inputs |
| Section padding | p-5 | Card content |
| Section header padding | px-5 py-3 | Section headers |
| Item padding | px-5 py-4 | List items |
| Border | border-border | All borders (no /50 variants) |
| Section header bg | bg-ocean-light/30 | All section headers |
| Section gap | space-y-6 | Between sections |

### Date Range Picker
- Replace native `<input type="date">` with popover calendar
- Use existing `Calendar` component with range selection mode
- `react-day-picker` range mode (already installed)
- Styled with ocean/sand palette

### Skeleton Loading Screens
- `app/(app)/dashboard/loading.tsx` — skeleton cards matching image card layout
- `app/(app)/trips/[id]/edit/loading.tsx` — skeleton sidebar + section placeholders
- Uses existing `Skeleton` component

### Spinner Component
- Small reusable `Spinner` component (animated Loader2 icon from lucide)
- Replace text-changing loading states with spinner in buttons
- Use with `useTransition` for all async actions

## Technical Notes

- Unsplash API key stored in env var `UNSPLASH_ACCESS_KEY`
- Server action to fetch + store image URL (called during trip creation)
- Existing `cover_image_url` column already in trips table — no migration needed
- View/edit toggle is client-side state only — no DB changes
- All style changes are Tailwind classes — no new CSS variables needed
