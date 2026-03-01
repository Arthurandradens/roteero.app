# Frontend Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Redesign dashboard trip cards with destination images, add view/edit toggle to the edit page sections, replace native date inputs with a popover range picker, standardize styles, and add skeleton loading screens.

**Architecture:** Four independent workstreams — (1) Unsplash integration + trip card images, (2) edit view view/edit toggle per section, (3) date range picker popover, (4) style standardization + skeleton loading. Each workstream can be committed independently.

**Tech Stack:** Next.js 15 App Router, Tailwind CSS, shadcn/ui (Radix), react-day-picker v8 (range mode), Unsplash API, lucide-react icons.

---

## Task 1: Unsplash Image Utility

**Files:**
- Create: `lib/unsplash.ts`
- Modify: `.env.local.example` (add `UNSPLASH_ACCESS_KEY`)

**Step 1: Create the Unsplash fetch utility**

Create `lib/unsplash.ts`:

```typescript
const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;

export async function fetchDestinationImage(destination: string): Promise<string | null> {
  if (!UNSPLASH_ACCESS_KEY || !destination) return null;

  try {
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(destination + " travel")}&orientation=landscape&per_page=1`,
      {
        headers: { Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}` },
        next: { revalidate: 86400 },
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.results?.[0]?.urls?.regular ?? null;
  } catch {
    return null;
  }
}
```

**Step 2: Add env var to example file**

Append to `.env.local.example`:
```
# Unsplash (trip cover images)
UNSPLASH_ACCESS_KEY=...
```

**Step 3: Commit**

```bash
git add lib/unsplash.ts .env.local.example
git commit -m "feat: add Unsplash image fetch utility"
```

---

## Task 2: Hook Unsplash into Trip Creation

**Files:**
- Modify: `lib/actions/trips.ts:15-55` (createTrip)
- Modify: `lib/actions/trips.ts:75-177` (saveGeneratedTrip)

**Step 1: Import and call fetchDestinationImage in createTrip**

In `lib/actions/trips.ts`, add import at top:
```typescript
import { fetchDestinationImage } from "@/lib/unsplash";
```

In `createTrip()`, after the trip is inserted (line 41) and before the section creation (line 48), add:
```typescript
  // Fetch cover image from Unsplash
  const coverImageUrl = await fetchDestinationImage(parsed.data.destination);
  if (coverImageUrl) {
    await supabase.from("trips").update({ cover_image_url: coverImageUrl }).eq("id", trip.id);
  }
```

**Step 2: Do the same in saveGeneratedTrip**

After line 111 (`if (error || !trip) throw...`) and before line 114 (section creation), add:
```typescript
  // Fetch cover image from Unsplash
  const coverImageUrl = await fetchDestinationImage(data.destination);
  if (coverImageUrl) {
    await supabase.from("trips").update({ cover_image_url: coverImageUrl }).eq("id", trip.id);
  }
```

**Step 3: Verify build**

Run: `npm run build`
Expected: No TypeScript errors.

**Step 4: Commit**

```bash
git add lib/actions/trips.ts
git commit -m "feat: fetch Unsplash cover image on trip creation"
```

---

## Task 3: Redesign TripCard with Cover Image

**Files:**
- Modify: `components/TripCard.tsx` (full rewrite)

**Step 1: Rewrite TripCard with image layout**

Replace the entire content of `components/TripCard.tsx`:

```typescript
import Link from "next/link";
import Image from "next/image";
import { Calendar, ExternalLink, MapPin } from "lucide-react";
import type { Trip } from "@/lib/types/database";
import { format } from "date-fns";
import { getUserLocale } from "@/lib/i18n/get-user-locale";
import { getDictionary } from "@/lib/i18n/get-dictionary";

interface TripCardProps {
  trip: Trip;
  badge?: string;
}

export default async function TripCard({ trip, badge }: TripCardProps) {
  const locale = await getUserLocale();
  const dict = await getDictionary(locale);
  const t = (key: string) => (dict as Record<string, string>)[key] ?? key;

  return (
    <Link
      href={`/trips/${trip.id}/edit`}
      className="group relative block rounded-2xl border border-border bg-card overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-[hsl(var(--ocean)/0.25)]"
    >
      {/* Cover image */}
      <div className="relative aspect-[16/9] bg-gradient-to-br from-[hsl(var(--ocean-light))] to-[hsl(var(--coral)/0.15)]">
        {trip.cover_image_url ? (
          <Image
            src={trip.cover_image_url}
            alt={trip.destination || trip.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <MapPin className="w-8 h-8 text-[hsl(var(--ocean)/0.3)]" />
          </div>
        )}
        {/* Gradient overlay at bottom */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent" />
        {badge && (
          <span className="absolute top-3 right-3 text-[10px] font-medium font-body uppercase tracking-wide rounded-full border border-white/20 bg-white/80 backdrop-blur-sm text-foreground px-2 py-0.5">
            {badge}
          </span>
        )}
      </div>

      {/* Info section */}
      <div className="p-4">
        <h3 className="font-display text-lg font-bold text-foreground group-hover:text-[hsl(var(--ocean))] transition-colors line-clamp-1">
          {trip.title}
        </h3>
        {trip.destination && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground font-body mt-1">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">{trip.destination}</span>
          </div>
        )}

        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
          {trip.start_date ? (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-body">
              <Calendar className="w-3 h-3" />
              {format(new Date(trip.start_date), "MMM d")}
              {trip.end_date && ` – ${format(new Date(trip.end_date), "MMM d, yyyy")}`}
            </div>
          ) : (
            <span className="text-xs text-muted-foreground/50 font-body">{t("tripCard.noDates")}</span>
          )}
          {trip.is_public && (
            <span
              onClick={(e) => {
                e.preventDefault();
                window.open(`/t/${trip.share_slug}`, "_blank");
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[hsl(var(--ocean))] font-body rounded-full border border-[hsl(var(--ocean)/0.15)] bg-[hsl(var(--ocean-light)/0.3)] px-2.5 py-0.5 transition-colors hover:bg-[hsl(var(--ocean-light))]"
            >
              {t("tripCard.share")} <ExternalLink className="w-2.5 h-2.5" />
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
```

**Step 2: Add Unsplash domain to next.config**

Check `next.config.ts` (or `.mjs`/`.js`) and ensure `images.remotePatterns` includes Unsplash:

```typescript
images: {
  remotePatterns: [
    { protocol: "https", hostname: "images.unsplash.com" },
  ],
},
```

**Step 3: Verify with dev server**

Run: `npm run dev`
Navigate to `/dashboard` and verify cards render with images (or gradient fallback).

**Step 4: Commit**

```bash
git add components/TripCard.tsx next.config.ts
git commit -m "feat: redesign trip cards with destination cover images"
```

---

## Task 4: Date Range Picker Component

**Files:**
- Create: `components/ui/date-range-picker.tsx`

**Step 1: Create the DateRangePicker component**

Create `components/ui/date-range-picker.tsx`:

```typescript
"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";

interface DateRangePickerProps {
  startDate: string | null;
  endDate: string | null;
  onRangeChange: (range: { start_date: string | null; end_date: string | null }) => void;
  startLabel?: string;
  endLabel?: string;
  className?: string;
}

export function DateRangePicker({
  startDate,
  endDate,
  onRangeChange,
  startLabel = "Start",
  endLabel = "End",
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);

  const selected: DateRange | undefined =
    startDate || endDate
      ? {
          from: startDate ? new Date(startDate + "T00:00:00") : undefined,
          to: endDate ? new Date(endDate + "T00:00:00") : undefined,
        }
      : undefined;

  const handleSelect = (range: DateRange | undefined) => {
    const start = range?.from ? format(range.from, "yyyy-MM-dd") : null;
    const end = range?.to ? format(range.to, "yyyy-MM-dd") : null;
    onRangeChange({ start_date: start, end_date: end });
  };

  const displayText = () => {
    if (startDate && endDate) {
      return `${format(new Date(startDate + "T00:00:00"), "MMM d")} – ${format(new Date(endDate + "T00:00:00"), "MMM d, yyyy")}`;
    }
    if (startDate) {
      return format(new Date(startDate + "T00:00:00"), "MMM d, yyyy");
    }
    return `${startLabel} – ${endLabel}`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-full justify-start text-left font-body text-sm h-10",
            !startDate && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
          {displayText()}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          selected={selected}
          onSelect={handleSelect}
          numberOfMonths={2}
          defaultMonth={selected?.from}
        />
      </PopoverContent>
    </Popover>
  );
}
```

**Step 2: Commit**

```bash
git add components/ui/date-range-picker.tsx
git commit -m "feat: add DateRangePicker component with popover calendar"
```

---

## Task 5: Replace Native Date Inputs in Sidebar

**Files:**
- Modify: `components/trip-editor/TripEditorSidebar.tsx:64-83`

**Step 1: Replace the date input grid with DateRangePicker**

In `TripEditorSidebar.tsx`:

Add import at top:
```typescript
import { DateRangePicker } from "@/components/ui/date-range-picker";
```

Replace the date grid block (lines 64-83) — the `<div className="grid grid-cols-2 gap-2">` and its contents — with:

```typescript
            <div className="space-y-1">
              <Label className="font-body text-xs">{t("editor.dates")}</Label>
              <DateRangePicker
                startDate={trip.start_date}
                endDate={trip.end_date}
                onRangeChange={(range) => updateTrip(trip.id, range)}
                startLabel={t("editor.start")}
                endLabel={t("editor.end")}
              />
            </div>
```

Note: If the `editor.dates` translation key doesn't exist yet, add it to the locale dictionaries or fall back to "Dates".

**Step 2: Verify with dev server**

Run: `npm run dev`
Navigate to `/trips/[id]/edit` and verify the date picker opens as popover with range selection.

**Step 3: Commit**

```bash
git add components/trip-editor/TripEditorSidebar.tsx
git commit -m "feat: replace native date inputs with popover range picker"
```

---

## Task 6: Edit View — Section View/Edit Toggle (ScheduleEditor)

**Files:**
- Modify: `components/trip-editor/ScheduleEditor.tsx` (full rewrite)

**Step 1: Add view/edit state and refactor ScheduleEditor**

Rewrite `components/trip-editor/ScheduleEditor.tsx`. The key changes:
- Add `const [editing, setEditing] = useState(false)` state
- When `!editing`: render a clean read-only timeline view
- When `editing`: render the current input-based edit view
- Section header gets a pencil icon button (edit) or check icon button (done)
- Viewers never see the edit button

```typescript
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Plus, Trash2, Clock, MapPin, Pencil, Check } from "lucide-react";
import { addDay, removeDay, addActivity, updateActivity, removeActivity } from "@/lib/actions/schedule";
import ActivityFeedback from "./ActivityFeedback";
import type { TripDayWithActivities, ActivityCommentWithProfile, ActivityVoteSummary, TripRole } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";

interface Props {
  tripId: string;
  days: TripDayWithActivities[];
  role: TripRole;
  currentUserId: string;
  voteSummaries: Record<string, ActivityVoteSummary>;
  activityComments: Record<string, ActivityCommentWithProfile[]>;
}

export default function ScheduleEditor({ tripId, days, role, currentUserId, voteSummaries, activityComments }: Props) {
  const { t } = useTranslation();
  const isViewer = role === "viewer";
  const [editing, setEditing] = useState(false);

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-display font-bold text-foreground">{t("editor.schedule")}</h2>
        <div className="flex items-center gap-2">
          {editing && (
            <Button
              size="sm"
              variant="outline"
              className="font-body"
              onClick={() => addDay(tripId, null, `Day ${days.length + 1}`)}
            >
              <Plus className="w-4 h-4 mr-1" />
              {t("editor.addDay")}
            </Button>
          )}
          {!isViewer && (
            <Button
              size="sm"
              variant={editing ? "default" : "ghost"}
              className="font-body"
              onClick={() => setEditing(!editing)}
            >
              {editing ? (
                <><Check className="w-4 h-4 mr-1" />{t("editor.done")}</>
              ) : (
                <><Pencil className="w-4 h-4 mr-1" />{t("editor.edit")}</>
              )}
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-6">
        {days.map((day) => (
          <Card key={day.id} className={editing ? "overflow-hidden ring-2 ring-[hsl(var(--ocean)/0.3)]" : "overflow-hidden"}>
            <div className="px-5 py-3 bg-ocean-light/30 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                {editing ? (
                  <Input
                    defaultValue={day.label}
                    className="font-display font-bold text-lg bg-transparent border-none p-0 h-auto w-48"
                    placeholder="Day label"
                  />
                ) : (
                  <span className="font-display font-bold text-lg">{day.label}</span>
                )}
              </div>
              {editing && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => removeDay(day.id, tripId)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>

            <div className="divide-y divide-border">
              {day.activities.map((act) => {
                const voteSummary = voteSummaries[act.id];
                const comments = activityComments[act.id];

                return (
                  <div key={act.id}>
                    <div className="px-5 py-4 space-y-2">
                      {editing ? (
                        <>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1 shrink-0">
                              <Clock className="w-4 h-4 text-[hsl(var(--ocean))]" />
                              <Input
                                defaultValue={act.time}
                                className="font-body text-sm w-20 h-10"
                                placeholder="HH:MM"
                                onBlur={(e) => updateActivity(act.id, tripId, { time: e.target.value })}
                              />
                            </div>
                            <Input
                              defaultValue={act.title}
                              className="font-body font-semibold h-10"
                              placeholder="Activity title"
                              onBlur={(e) => updateActivity(act.id, tripId, { title: e.target.value })}
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive shrink-0"
                              onClick={() => removeActivity(act.id, tripId)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                          <div className="flex items-center gap-3 pl-9">
                            <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            <Input
                              defaultValue={act.location}
                              className="font-body text-sm h-10"
                              placeholder="Location"
                              onBlur={(e) => updateActivity(act.id, tripId, { location: e.target.value })}
                            />
                          </div>
                          <div className="pl-9">
                            <Input
                              defaultValue={act.description}
                              className="font-body text-sm h-10 text-muted-foreground"
                              placeholder="Description"
                              onBlur={(e) => updateActivity(act.id, tripId, { description: e.target.value })}
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Clock className="w-4 h-4 text-[hsl(var(--ocean))]" />
                              <span className="font-body text-sm font-medium text-[hsl(var(--ocean))] w-14">{act.time}</span>
                            </div>
                            <span className="font-body font-semibold text-foreground">{act.title}</span>
                          </div>
                          {act.location && (
                            <div className="flex items-center gap-1.5 pl-[4.5rem]">
                              <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                              <span className="font-body text-sm text-muted-foreground">{act.location}</span>
                            </div>
                          )}
                          {act.description && (
                            <p className="font-body text-sm text-muted-foreground pl-[4.5rem]">{act.description}</p>
                          )}
                        </>
                      )}
                    </div>
                    {voteSummary && comments && (
                      <ActivityFeedback
                        activityId={act.id}
                        tripId={tripId}
                        voteSummary={voteSummary}
                        comments={comments}
                        currentUserId={currentUserId}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {editing && (
              <div className="px-5 py-3 border-t border-border">
                <Button
                  size="sm"
                  variant="ghost"
                  className="font-body text-sm"
                  onClick={() => addActivity(day.id, tripId)}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  {t("editor.addActivity")}
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </section>
  );
}
```

**Step 2: Verify with dev server**

Run: `npm run dev`
Navigate to edit page. Verify schedule shows clean read view by default. Click pencil to enter edit mode. Click done to exit.

**Step 3: Commit**

```bash
git add components/trip-editor/ScheduleEditor.tsx
git commit -m "feat: add view/edit toggle to schedule section"
```

---

## Task 7: Edit View — Section View/Edit Toggle (ChecklistEditor)

**Files:**
- Modify: `components/trip-editor/ChecklistEditor.tsx`

**Step 1: Add view/edit toggle to ChecklistEditor**

Same pattern as ScheduleEditor. Add `useState(false)` for editing state. When not editing, show emoji + label as plain text. When editing, show inputs. Section header gets pencil/done toggle.

Replace the full component:

```typescript
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Plus, Trash2, Pencil, Check } from "lucide-react";
import { addChecklistItem, updateChecklistItem, removeChecklistItem } from "@/lib/actions/checklist";
import type { ChecklistItem, TripRole } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";

interface Props {
  tripId: string;
  items: ChecklistItem[];
  role: TripRole;
}

export default function ChecklistEditor({ tripId, items, role }: Props) {
  const { t } = useTranslation();
  const isViewer = role === "viewer";
  const [editing, setEditing] = useState(false);

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-display font-bold text-foreground">{t("editor.checklist")}</h2>
        <div className="flex items-center gap-2">
          {editing && (
            <Button
              size="sm"
              variant="outline"
              className="font-body"
              onClick={() => addChecklistItem(tripId)}
            >
              <Plus className="w-4 h-4 mr-1" />
              {t("editor.addItem")}
            </Button>
          )}
          {!isViewer && (
            <Button
              size="sm"
              variant={editing ? "default" : "ghost"}
              className="font-body"
              onClick={() => setEditing(!editing)}
            >
              {editing ? (
                <><Check className="w-4 h-4 mr-1" />{t("editor.done")}</>
              ) : (
                <><Pencil className="w-4 h-4 mr-1" />{t("editor.edit")}</>
              )}
            </Button>
          )}
        </div>
      </div>

      <Card className={editing ? "ring-2 ring-[hsl(var(--ocean)/0.3)]" : ""}>
        <div className="divide-y divide-border">
          {items.map((item) => (
            <div key={item.id} className="px-5 py-4 flex items-center gap-3">
              {editing ? (
                <>
                  <Input
                    defaultValue={item.emoji}
                    className="font-body text-lg w-12 h-10 text-center"
                    placeholder="🎒"
                    onBlur={(e) => updateChecklistItem(item.id, tripId, { emoji: e.target.value })}
                  />
                  <Input
                    defaultValue={item.label}
                    className="font-body h-10 flex-1"
                    placeholder="Item name"
                    onBlur={(e) => updateChecklistItem(item.id, tripId, { label: e.target.value })}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive shrink-0"
                    onClick={() => removeChecklistItem(item.id, tripId)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </>
              ) : (
                <>
                  <span className="text-lg w-8 text-center">{item.emoji}</span>
                  <span className="font-body flex-1 text-foreground">{item.label}</span>
                </>
              )}
            </div>
          ))}
          {items.length === 0 && (
            <div className="px-5 py-8 text-center text-muted-foreground font-body text-sm">
              {t("editor.noItems")}
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
```

**Step 2: Verify and commit**

```bash
git add components/trip-editor/ChecklistEditor.tsx
git commit -m "feat: add view/edit toggle to checklist section"
```

---

## Task 8: Edit View — Section View/Edit Toggle (CostEditor)

**Files:**
- Modify: `components/trip-editor/CostEditor.tsx`

**Step 1: Add view/edit toggle to CostEditor**

Same pattern. Replace full component:

```typescript
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Pencil, Check } from "lucide-react";
import { addCostItem, updateCostItem, removeCostItem } from "@/lib/actions/costs";
import type { CostItem, TripRole } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";

interface Props {
  tripId: string;
  items: CostItem[];
  role: TripRole;
}

export default function CostEditor({ tripId, items, role }: Props) {
  const { t } = useTranslation();
  const total = items.reduce((sum, item) => sum + Number(item.amount), 0);
  const isViewer = role === "viewer";
  const [editing, setEditing] = useState(false);

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-display font-bold text-foreground">{t("editor.costs")}</h2>
        <div className="flex items-center gap-2">
          {editing && (
            <Button
              size="sm"
              variant="outline"
              className="font-body"
              onClick={() => addCostItem(tripId)}
            >
              <Plus className="w-4 h-4 mr-1" />
              {t("editor.addCost")}
            </Button>
          )}
          {!isViewer && (
            <Button
              size="sm"
              variant={editing ? "default" : "ghost"}
              className="font-body"
              onClick={() => setEditing(!editing)}
            >
              {editing ? (
                <><Check className="w-4 h-4 mr-1" />{t("editor.done")}</>
              ) : (
                <><Pencil className="w-4 h-4 mr-1" />{t("editor.edit")}</>
              )}
            </Button>
          )}
        </div>
      </div>

      <Card className={editing ? "ring-2 ring-[hsl(var(--ocean)/0.3)]" : ""}>
        <div className="divide-y divide-border">
          {items.map((item) => (
            <div key={item.id} className="px-5 py-4 flex items-center gap-3">
              {editing ? (
                <>
                  <Input
                    defaultValue={item.label}
                    className="font-body h-10 flex-1"
                    placeholder="Cost description"
                    onBlur={(e) => updateCostItem(item.id, tripId, { label: e.target.value })}
                  />
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-sm text-muted-foreground font-body">R$</span>
                    <Input
                      defaultValue={item.amount.toString()}
                      type="number"
                      className="font-body h-10 w-24 text-right"
                      placeholder="0"
                      onBlur={(e) => updateCostItem(item.id, tripId, { amount: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Switch
                      defaultChecked={item.per_person}
                      onCheckedChange={(checked) => updateCostItem(item.id, tripId, { per_person: checked })}
                    />
                    <Label className="text-xs text-muted-foreground font-body">{t("editor.perPerson")}</Label>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive shrink-0"
                    onClick={() => removeCostItem(item.id, tripId)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </>
              ) : (
                <>
                  <span className="font-body flex-1 text-foreground">{item.label}</span>
                  <span className="text-sm font-medium text-foreground font-body shrink-0">
                    R$ {Number(item.amount).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                  {item.per_person && (
                    <span className="text-xs text-muted-foreground font-body shrink-0">
                      ({t("editor.perPerson")})
                    </span>
                  )}
                </>
              )}
            </div>
          ))}
          {items.length === 0 && (
            <div className="px-5 py-8 text-center text-muted-foreground font-body text-sm">
              {t("editor.noCosts")}
            </div>
          )}
        </div>
        {items.length > 0 && (
          <div className="px-5 py-4 border-t border-border bg-ocean-light/30 flex items-center justify-between">
            <span className="font-body font-semibold text-foreground">{t("editor.total")}</span>
            <span className="font-body font-bold text-lg text-foreground">
              R$ {total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </span>
          </div>
        )}
      </Card>
    </section>
  );
}
```

**Step 2: Verify and commit**

```bash
git add components/trip-editor/CostEditor.tsx
git commit -m "feat: add view/edit toggle to costs section"
```

---

## Task 9: Skeleton Loading — Dashboard

**Files:**
- Create: `app/(app)/dashboard/loading.tsx`

**Step 1: Create dashboard loading skeleton**

```typescript
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-sand-light">
      {/* Header skeleton */}
      <div className="border-b border-border bg-card">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 py-10">
        <Skeleton className="h-9 w-48 mb-8" />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border bg-card overflow-hidden">
              <Skeleton className="aspect-[16/9] w-full rounded-none" />
              <div className="p-4 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <div className="pt-3 border-t border-border">
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add app/\(app\)/dashboard/loading.tsx
git commit -m "feat: add skeleton loading screen for dashboard"
```

---

## Task 10: Skeleton Loading — Trip Edit Page

**Files:**
- Create: `app/(app)/trips/[id]/edit/loading.tsx`

**Step 1: Create edit page loading skeleton**

```typescript
import { Skeleton } from "@/components/ui/skeleton";

export default function TripEditLoading() {
  return (
    <div className="min-h-screen bg-sand-light">
      {/* Header skeleton */}
      <div className="border-b border-border bg-card">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 flex gap-8">
        {/* Sidebar skeleton */}
        <aside className="w-72 shrink-0 space-y-6">
          <div className="space-y-4">
            <Skeleton className="h-6 w-32" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
          <Skeleton className="h-px w-full" />
          <div className="space-y-3">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-9 w-full" />
          </div>
        </aside>

        {/* Main content skeleton */}
        <main className="flex-1 space-y-8">
          {/* Schedule section skeleton */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <Skeleton className="h-7 w-32" />
              <Skeleton className="h-8 w-16" />
            </div>
            <div className="rounded-lg border border-border bg-card overflow-hidden">
              <div className="px-5 py-3 bg-ocean-light/30 border-b border-border">
                <Skeleton className="h-6 w-24" />
              </div>
              <div className="divide-y divide-border">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="px-5 py-4 space-y-2">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-4 w-14" />
                      <Skeleton className="h-4 w-48" />
                    </div>
                    <Skeleton className="h-3 w-32 ml-[4.5rem]" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Checklist section skeleton */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-8 w-16" />
            </div>
            <div className="rounded-lg border border-border bg-card">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="px-5 py-4 flex items-center gap-3 border-b border-border last:border-0">
                  <Skeleton className="h-6 w-8" />
                  <Skeleton className="h-4 w-40" />
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add app/\(app\)/trips/\[id\]/edit/loading.tsx
git commit -m "feat: add skeleton loading screen for trip edit page"
```

---

## Task 11: Add Missing Translation Keys

**Files:**
- Modify: locale dictionary files (find with `grep -r "editor.done" lib/i18n/` or similar)

**Step 1: Find locale files**

Look for the i18n dictionary files (likely in `lib/i18n/dictionaries/` or similar).

**Step 2: Add new translation keys**

Add these keys to both English and Portuguese dictionaries:

```json
"editor.edit": "Edit",
"editor.done": "Done",
"editor.dates": "Dates"
```

Portuguese:
```json
"editor.edit": "Editar",
"editor.done": "Concluído",
"editor.dates": "Datas"
```

**Step 3: Commit**

```bash
git add lib/i18n/
git commit -m "feat: add translation keys for edit/done/dates"
```

---

## Task 12: Final Verification and Build

**Step 1: Run full build**

Run: `npm run build`
Expected: Clean build with no errors.

**Step 2: Run lint**

Run: `npm run lint`
Expected: No lint errors.

**Step 3: Manual verification checklist**

Run: `npm run dev` and verify:
- [ ] Dashboard: trip cards show destination images (or gradient fallback)
- [ ] Dashboard: skeleton loading shows while page loads
- [ ] Edit page: sections default to clean read view
- [ ] Edit page: pencil button toggles to edit mode with ocean ring highlight
- [ ] Edit page: done button exits edit mode
- [ ] Edit page: date picker opens as popover with range selection
- [ ] Edit page: skeleton loading shows while page loads
- [ ] Edit page: all inputs use consistent h-10 height
- [ ] Edit page: viewer role sees no edit buttons
- [ ] All section headers use bg-ocean-light/30 consistently

**Step 4: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix: final polish for frontend redesign"
```
