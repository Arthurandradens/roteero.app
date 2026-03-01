# localStorage Persistence Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add localStorage persistence across the app to preserve checklist progress, wizard drafts, editor backups, and feedback cache.

**Architecture:** A centralized `useLocalStorage<T>` hook provides typed, expiry-aware localStorage access. Each feature integrates the hook with its own namespaced key. No new dependencies.

**Tech Stack:** React hooks, localStorage API, TypeScript generics

---

### Task 1: Create the `useLocalStorage` hook

**Files:**
- Create: `hooks/use-local-storage.ts`

**Step 1: Create the hook file**

```typescript
"use client";

import { useState, useEffect, useCallback } from "react";

interface StorageEntry<T> {
  value: T;
  timestamp: number;
}

export function useLocalStorage<T>(
  key: string,
  defaultValue: T,
  options?: { expiry?: number }
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const prefixedKey = `roteero_${key}`;

  const [storedValue, setStoredValue] = useState<T>(defaultValue);

  // Hydrate from localStorage on mount (client-only)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(prefixedKey);
      if (raw === null) return;

      const entry: StorageEntry<T> = JSON.parse(raw);

      // Check expiry
      if (options?.expiry) {
        const age = Date.now() - entry.timestamp;
        if (age > options.expiry) {
          localStorage.removeItem(prefixedKey);
          return;
        }
      }

      setStoredValue(entry.value);
    } catch {
      localStorage.removeItem(prefixedKey);
    }
  }, [prefixedKey, options?.expiry]);

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStoredValue((prev) => {
        const next = value instanceof Function ? value(prev) : value;
        try {
          const entry: StorageEntry<T> = {
            value: next,
            timestamp: Date.now(),
          };
          localStorage.setItem(prefixedKey, JSON.stringify(entry));
        } catch {
          // Storage full or unavailable — silently fail
        }
        return next;
      });
    },
    [prefixedKey]
  );

  const clearValue = useCallback(() => {
    setStoredValue(defaultValue);
    try {
      localStorage.removeItem(prefixedKey);
    } catch {
      // Silently fail
    }
  }, [prefixedKey, defaultValue]);

  return [storedValue, setValue, clearValue];
}
```

**Step 2: Verify the hook compiles**

Run: `npx tsc --noEmit hooks/use-local-storage.ts`
Expected: No errors

**Step 3: Commit**

```bash
git add hooks/use-local-storage.ts
git commit -m "feat: add useLocalStorage hook with expiry support"
```

---

### Task 2: Persist checklist progress (homepage)

**Files:**
- Modify: `components/ChecklistSection.tsx` (lines 19-27)

**Step 1: Replace useState with useLocalStorage**

At the top of the file, add the import:
```typescript
import { useLocalStorage } from "@/hooks/use-local-storage";
```

Replace line 19:
```typescript
// Before:
const [checked, setChecked] = useState<Set<string>>(new Set());

// After:
const [checkedArray, setCheckedArray] = useLocalStorage<string[]>(
  "checklist_home",
  []
);
const checked = new Set(checkedArray);
```

Update the `toggle` function (lines 21-27):
```typescript
const toggle = (id: string) => {
  setCheckedArray((prev) => {
    const set = new Set(prev);
    set.has(id) ? set.delete(id) : set.add(id);
    return Array.from(set);
  });
};
```

Remove the `useState` import if no longer needed (keep if used elsewhere in file).

**Step 2: Verify dev server loads without errors**

Run: `npm run build`
Expected: Compiles without errors

**Step 3: Commit**

```bash
git add components/ChecklistSection.tsx
git commit -m "feat: persist homepage checklist progress in localStorage"
```

---

### Task 3: Persist checklist progress (trip view)

**Files:**
- Modify: `components/trip-view/ChecklistSectionView.tsx` (lines 14-24)

**Step 1: Add import and replace state**

Add import:
```typescript
import { useLocalStorage } from "@/hooks/use-local-storage";
```

The component receives items as props. It needs a trip ID for scoping. Check if `tripId` is available as a prop or from items. The items have `trip_id` on them, so use `items[0]?.trip_id`.

Replace line 14:
```typescript
// Before:
const [checked, setChecked] = useState<Set<string>>(new Set());

// After:
const tripId = items[0]?.trip_id ?? "unknown";
const [checkedArray, setCheckedArray] = useLocalStorage<string[]>(
  `checklist_${tripId}`,
  []
);
const checked = new Set(checkedArray);
```

Update the toggle function (lines 18-24):
```typescript
const toggle = (id: string) => {
  setCheckedArray((prev) => {
    const set = new Set(prev);
    set.has(id) ? set.delete(id) : set.add(id);
    return Array.from(set);
  });
};
```

**Step 2: Verify build**

Run: `npm run build`
Expected: Compiles without errors

**Step 3: Commit**

```bash
git add components/trip-view/ChecklistSectionView.tsx
git commit -m "feat: persist trip view checklist progress in localStorage"
```

---

### Task 4: Persist TripWizard draft state

**Files:**
- Modify: `components/trip-wizard/TripWizard.tsx` (lines 16-32)

**Step 1: Define draft interface and add import**

Add import:
```typescript
import { useLocalStorage } from "@/hooks/use-local-storage";
```

Define the draft type near the top of the file:
```typescript
interface WizardDraft {
  step: Step;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  vibes: TripVibe[];
  pace: TripPace;
  budget: TripBudget;
}
```

**Step 2: Replace individual useState calls with localStorage-backed draft**

Replace lines 16-29 with:
```typescript
const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

const [draft, setDraft, clearDraft] = useLocalStorage<WizardDraft>(
  "wizard_draft",
  {
    step: 1,
    destination: "",
    startDate: "",
    endDate: "",
    travelers: 2,
    vibes: [],
    pace: "balanced",
    budget: "mid-range",
  },
  { expiry: TWENTY_FOUR_HOURS }
);

const [error, setError] = useState<string | null>(null);
const [saving, setSaving] = useState(false);
const [generatedTrip, setGeneratedTrip] = useState<EnrichedTrip | null>(null);

// Derive individual values from draft
const step = draft.step;
const destination = draft.destination;
const startDate = draft.startDate;
const endDate = draft.endDate;
const travelers = draft.travelers;
const vibes = draft.vibes;
const pace = draft.pace;
const budget = draft.budget;
```

**Step 3: Create helper to update draft fields**

```typescript
const updateDraft = (updates: Partial<WizardDraft>) => {
  setDraft((prev) => ({ ...prev, ...updates }));
};
```

**Step 4: Update all setters throughout the component**

Replace all individual setters with `updateDraft`:
- `setStep(n)` → `updateDraft({ step: n })`
- `setDestination(v)` → `updateDraft({ destination: v })`
- `setStartDate(v)` → `updateDraft({ startDate: v })`
- `setEndDate(v)` → `updateDraft({ endDate: v })`
- `setTravelers(v)` → `updateDraft({ travelers: v })`
- `setVibes(v)` → `updateDraft({ vibes: v })`
- `setPace(v)` → `updateDraft({ pace: v })`
- `setBudget(v)` → `updateDraft({ budget: v })`

**Step 5: Clear draft on successful trip creation**

In `handleConfirm()`, after successful save (before router.push), add:
```typescript
clearDraft();
```

**Step 6: Verify build**

Run: `npm run build`
Expected: Compiles without errors

**Step 7: Commit**

```bash
git add components/trip-wizard/TripWizard.tsx
git commit -m "feat: persist trip wizard draft in localStorage with 24h expiry"
```

---

### Task 5: Add editor draft backup to `useAutoSave`

**Files:**
- Modify: `hooks/use-auto-save.ts` (lines 7-11, 14-16, 44-59)

**Step 1: Add localStorage backup to useAutoSave**

Import the hook:
```typescript
import { useLocalStorage } from "@/hooks/use-local-storage";
```

Add optional `localStorageKey` to options:
```typescript
interface UseAutoSaveOptions {
  endpoint: string;
  id: string;
  delay?: number;
  localStorageKey?: string; // e.g., "editor_{tripId}_schedule_{activityId}"
}
```

**Step 2: Add localStorage backup inside the hook**

After the existing state declarations (around line 16), add:
```typescript
const ONE_HOUR = 60 * 60 * 1000;
const [localDraft, setLocalDraft, clearLocalDraft] = useLocalStorage<Record<string, unknown> | null>(
  options.localStorageKey ?? `autosave_${options.id}`,
  null,
  { expiry: ONE_HOUR }
);
```

**Step 3: Save to localStorage when queueing**

In `queueSave` (around line 48), after merging into `pendingRef`, also update localStorage:
```typescript
const queueSave = useCallback(
  (data: Record<string, unknown>) => {
    pendingRef.current = { ...pendingRef.current, ...data };
    setStatus("pending");

    // Backup to localStorage
    setLocalDraft(pendingRef.current);

    // ... existing timer logic
  },
  [/* existing deps */, setLocalDraft]
);
```

**Step 4: Clear localStorage on successful save**

In `flush()` (around line 35), after successful fetch, clear the draft:
```typescript
setStatus("saved");
clearLocalDraft(); // Clear backup after successful server save
```

**Step 5: Expose localDraft for restore UI**

Return `localDraft` and `clearLocalDraft` from the hook:
```typescript
return { queueSave, flush, status, localDraft, clearLocalDraft };
```

**Step 6: Verify build**

Run: `npm run build`
Expected: Compiles without errors

**Step 7: Commit**

```bash
git add hooks/use-auto-save.ts
git commit -m "feat: add localStorage draft backup to useAutoSave hook"
```

---

### Task 6: Persist ActivityFeedback state

**Files:**
- Modify: `components/trip-editor/ActivityFeedback.tsx` (lines 28-35)

**Step 1: Add import**

```typescript
import { useLocalStorage } from "@/hooks/use-local-storage";
```

**Step 2: Persist comment visibility toggle**

Replace line 28:
```typescript
// Before:
const [showComments, setShowComments] = useState(false);

// After:
const [showComments, setShowComments] = useLocalStorage<boolean>(
  `feedback_comments_${activityId}`,
  false
);
```

Where `activityId` is derived from the component's props (check what prop provides the activity ID — likely `activityId` or `activity.id`).

**Step 3: Persist comment draft**

Replace line 29:
```typescript
// Before:
const [commentText, setCommentText] = useState("");

// After:
const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
const [commentText, setCommentText, clearCommentText] = useLocalStorage<string>(
  `feedback_draft_${activityId}`,
  "",
  { expiry: TWENTY_FOUR_HOURS }
);
```

After successful comment submission, call `clearCommentText()` instead of `setCommentText("")`.

**Step 4: Persist user vote cache**

Replace line 32:
```typescript
// Before:
const [userVote, setUserVote] = useState<boolean | null>(initialVoteSummary.user_vote);

// After:
const [userVote, setUserVote] = useLocalStorage<boolean | null>(
  `feedback_vote_${activityId}`,
  initialVoteSummary.user_vote
);
```

**Step 5: Verify build**

Run: `npm run build`
Expected: Compiles without errors

**Step 6: Commit**

```bash
git add components/trip-editor/ActivityFeedback.tsx
git commit -m "feat: persist activity feedback state in localStorage"
```

---

### Task 7: Final integration verification

**Step 1: Run full build**

Run: `npm run build`
Expected: Clean build with no errors

**Step 2: Run linter**

Run: `npm run lint`
Expected: No new lint errors

**Step 3: Manual verification checklist**

Test in browser:
1. Homepage checklist: check items → refresh → items still checked
2. Trip view checklist: check items → refresh → items still checked
3. Trip wizard: fill step 1 → close tab → reopen → form data restored
4. Trip wizard: complete creation → draft cleared
5. Editor: make changes → close before auto-save → reopen → draft available
6. Activity feedback: expand comments → type draft → refresh → both preserved
7. Activity feedback: vote → refresh → vote cached immediately

**Step 4: Final commit**

```bash
git commit -m "feat: complete localStorage persistence implementation"
```

---

## Summary of Changes

| File | Change |
|------|--------|
| `hooks/use-local-storage.ts` | New: centralized hook |
| `components/ChecklistSection.tsx` | Use localStorage for checked items |
| `components/trip-view/ChecklistSectionView.tsx` | Use localStorage for checked items (per trip) |
| `components/trip-wizard/TripWizard.tsx` | Persist all wizard draft state (24h expiry) |
| `hooks/use-auto-save.ts` | Add localStorage draft backup (1h expiry) |
| `components/trip-editor/ActivityFeedback.tsx` | Persist comments toggle, draft, votes |
