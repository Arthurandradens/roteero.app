# localStorage Persistence Design

**Date:** 2026-02-28
**Status:** Approved

## Problem

The app has several pieces of ephemeral client state that reset on page reload, causing friction:
- Checklist progress is lost on refresh
- Trip wizard form data is lost if the tab is closed mid-creation
- Editor drafts have no local backup if network fails during auto-save
- Activity feedback UI state (expanded comments, draft comments, vote cache) resets

## Approach

**Centralized `useLocalStorage<T>` hook** with namespaced keys. Each feature area uses the hook with its own key pattern and expiry settings.

### Core Hook API

```ts
useLocalStorage<T>(key: string, defaultValue: T, options?: { expiry?: number }): [T, (value: T | ((prev: T) => T)) => void, () => void]
```

- Returns `[value, setValue, clearValue]`
- Handles SSR hydration (returns `defaultValue` on server, reads localStorage on client mount)
- Optional TTL expiry in milliseconds
- JSON serialization with error recovery (falls back to default on corrupt data)
- Keys prefixed with `roteero_` namespace automatically

**Storage format:**
```json
{ "value": "<T>", "timestamp": 1234567890 }
```

## Feature Integration

### 1. TripWizard Draft

- **Key:** `roteero_wizard_draft`
- **Data:** `{ step, destination, startDate, endDate, travelers, vibes, pace, budget }`
- **Expiry:** 24 hours
- **Clear on:** successful trip creation
- **Behavior:** On mount, restore form state and step position if draft exists

### 2. Checklist Progress

- **Key:** `roteero_checklist_{tripId}`
- **Data:** `string[]` of checked item IDs
- **Expiry:** none
- **Behavior:** Persist checked items per trip; independent across trips

### 3. Editor Draft Backup

- **Key:** `roteero_editor_{tripId}_{section}`
- **Data:** current form values being edited (schedule activities, costs, checklist items)
- **Expiry:** 1 hour
- **Behavior:** On mount, compare localStorage timestamp with server data; if local is newer, offer to restore. Clear on successful server save.

### 4. Activity Feedback Cache

- **Key:** `roteero_feedback_{tripId}`
- **Data:** `{ expandedComments: string[], commentDrafts: Record<activityId, string>, votes: Record<activityId, boolean | null> }`
- **Expiry:** none for votes/expanded state; 24h for comment drafts
- **Behavior:** Votes serve as optimistic cache for fast reload

## Key Naming Convention

| Key | Scope | Lifetime |
|-----|-------|----------|
| `roteero_user` | Global (existing) | Until logout |
| `roteero_wizard_draft` | Global | 24h TTL |
| `roteero_checklist_{tripId}` | Per trip | Until trip end date |
| `roteero_editor_{tripId}_{section}` | Per trip section | 1h TTL |
| `roteero_feedback_{tripId}` | Per trip | No expiry |

## Cleanup Strategy

- Expired items are cleaned lazily (checked on read, removed if expired)
- No background cleanup process

## Decisions

- **No UI preference persistence** — editors always start in view mode
- **No cross-tab sync** — not needed for this use case
- **No third-party state library** — the hook approach fits existing patterns
