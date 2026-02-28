# Collaboration Feature Design

## Summary

Trip owners can invite others via email to collaborate on a trip. Collaborators are either **editors** (can modify trip content) or **viewers** (read-only, can vote and comment on activities). Invitations use a token-based email flow via Resend. Available to all users (no plan gating).

## Data Model

### `trip_invitations` (new table)

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| trip_id | uuid | FK to trips |
| invited_by | uuid | FK to profiles |
| email | text | invitee email |
| role | enum | 'editor' \| 'viewer' |
| token | text | unique, URL-safe |
| status | enum | 'pending' \| 'accepted' \| 'revoked' |
| created_at | timestamptz | |
| accepted_at | timestamptz | nullable |

### `trip_members` (existing table, used as-is)

id, trip_id, user_id, role ('viewer' | 'editor' | 'admin'), invited_at, accepted_at

### `activity_comments` (new table)

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| activity_id | uuid | FK to activities |
| user_id | uuid | FK to profiles |
| content | text | comment text |
| created_at | timestamptz | |

### `activity_votes` (new table)

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| activity_id | uuid | FK to activities |
| user_id | uuid | FK to profiles |
| vote | boolean | true = interested, false = not interested |
| created_at | timestamptz | |
| constraint | unique | (activity_id, user_id) — one vote per user per activity |

## Invitation Flow

### Sending

1. Trip owner opens trip settings -> "Members" tab
2. Enters email + selects role (editor/viewer) -> clicks "Invite"
3. Server action creates `trip_invitations` row with random token
4. Sends email via Resend with link: `/invite/{token}`
5. Pending invitations shown in Members tab (revoke/resend actions)

### Receiving

1. Recipient clicks email link -> `/invite/[token]` page
2. If not logged in -> redirected to login with `?next=/invite/{token}`
3. After login/signup -> token validated, `trip_members` row created, invitation marked accepted
4. Redirected to the trip page

### Token Rules

- Generated via `crypto.randomUUID()`
- Expire after 7 days
- One active invitation per email per trip (re-invite resends with new token)

## Permissions

| Action | Owner | Editor | Viewer |
|--------|-------|--------|--------|
| Edit trip details | Yes | Yes | No |
| Edit schedule/checklist/costs | Yes | Yes | No |
| Delete trip | Yes | No | No |
| Manage members | Yes | No | No |
| View trip content | Yes | Yes | Yes |
| Vote on activities | Yes | Yes | Yes |
| Comment on activities | Yes | Yes | Yes |

## RLS Policies

- `trip_members`: members can read own membership; owner can CRUD all members for their trips
- `trips`: members (editor/viewer) can SELECT trips they belong to
- `trip_days`, `activities`, `checklist_items`, `cost_items`: editors can INSERT/UPDATE/DELETE; viewers can SELECT
- `activity_comments`: members can SELECT all comments; members can INSERT own comments
- `activity_votes`: members can SELECT vote counts; members can INSERT/UPDATE own vote

## UI

### Trip Settings — Members Tab

- Current members list (avatar, name, role badge, remove button)
- Pending invitations list (email, role, resend/revoke actions)
- Invite form: email input + role dropdown + "Send Invite" button

### Trip Page — Role-Aware

- Editors: same editing UI as owner, minus delete trip and manage members
- Viewers: read-only, no edit controls
- All members: vote toggle + comment thread on each activity card

### Activity Feedback

- Vote: two icon buttons (interested/not interested) with aggregate counts
- Comments: collapsible thread per activity, newest first, avatar + name + timestamp, text input to add

### Dashboard

- "My Trips" section for owned trips
- "Shared with me" section for trips where user is a member (with role badge)

## Technical

- **Email**: Resend (`resend` npm package, `RESEND_API_KEY` env var)
- **Email template**: simple HTML — trip name, inviter name, role, CTA button
- **Feature flag**: remove `collaboration` from Pro-only gating (free for all)
