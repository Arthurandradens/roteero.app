# Collaboration Feature Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Allow trip owners to invite collaborators (editors/viewers) via email, with activity-level voting and commenting for all members.

**Architecture:** Token-based email invitations via Resend. New Supabase tables for invitations, comments, and votes. RLS policies enforce role-based access. Server actions handle all mutations. Trip editor becomes role-aware (owner/editor/viewer).

**Tech Stack:** Supabase (Postgres + RLS), Resend (email), Next.js server actions, Zod validation, shadcn/ui components, Lucide icons.

---

### Task 1: Database Migration — Invitations, Comments, Votes Tables + RLS

**Files:**
- Create: `supabase/migrations/005_collaboration.sql`

**Step 1: Write the migration SQL**

```sql
-- Trip invitations
create table public.trip_invitations (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  invited_by uuid references public.profiles(id) on delete cascade not null,
  email text not null,
  role text not null default 'viewer' check (role in ('viewer', 'editor')),
  token text not null unique default encode(gen_random_bytes(32), 'hex'),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique(trip_id, email)
);

alter table public.trip_invitations enable row level security;

-- Activity comments
create table public.activity_comments (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references public.activities(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  content text not null check (char_length(content) > 0 and char_length(content) <= 1000),
  created_at timestamptz not null default now()
);

alter table public.activity_comments enable row level security;

-- Activity votes
create table public.activity_votes (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references public.activities(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  vote boolean not null,
  created_at timestamptz not null default now(),
  unique(activity_id, user_id)
);

alter table public.activity_votes enable row level security;

-- Helper function: check if user is a member of a trip (or owner)
create or replace function public.is_trip_member(p_trip_id uuid, p_user_id uuid)
returns boolean as $$
  select exists(
    select 1 from public.trips where id = p_trip_id and owner_id = p_user_id
  ) or exists(
    select 1 from public.trip_members where trip_id = p_trip_id and user_id = p_user_id and accepted_at is not null
  );
$$ language sql security definer stable;

-- Helper function: check if user is an editor (or owner)
create or replace function public.is_trip_editor(p_trip_id uuid, p_user_id uuid)
returns boolean as $$
  select exists(
    select 1 from public.trips where id = p_trip_id and owner_id = p_user_id
  ) or exists(
    select 1 from public.trip_members where trip_id = p_trip_id and user_id = p_user_id and role in ('editor', 'admin') and accepted_at is not null
  );
$$ language sql security definer stable;

-- RLS: trip_members
create policy "Users can view their own memberships"
  on public.trip_members for select
  using (user_id = auth.uid());

create policy "Trip owners can view all members"
  on public.trip_members for select
  using (exists(select 1 from public.trips where id = trip_id and owner_id = auth.uid()));

create policy "Trip owners can insert members"
  on public.trip_members for insert
  with check (exists(select 1 from public.trips where id = trip_id and owner_id = auth.uid()));

create policy "Trip owners can delete members"
  on public.trip_members for delete
  using (exists(select 1 from public.trips where id = trip_id and owner_id = auth.uid()));

-- RLS: trip_invitations
create policy "Trip owners can manage invitations"
  on public.trip_invitations for all
  using (exists(select 1 from public.trips where id = trip_id and owner_id = auth.uid()));

create policy "Anyone can read invitation by token"
  on public.trip_invitations for select
  using (true);

-- RLS: trips — members can view trips they belong to
create policy "Members can view trips they belong to"
  on public.trips for select
  using (
    exists(select 1 from public.trip_members where trip_id = id and user_id = auth.uid() and accepted_at is not null)
  );

-- RLS: trip content — editors can modify, viewers can read
-- trip_days
create policy "Members can view trip days"
  on public.trip_days for select
  using (public.is_trip_member(trip_id, auth.uid()));

create policy "Editors can insert trip days"
  on public.trip_days for insert
  with check (public.is_trip_editor(trip_id, auth.uid()));

create policy "Editors can update trip days"
  on public.trip_days for update
  using (public.is_trip_editor(trip_id, auth.uid()));

create policy "Editors can delete trip days"
  on public.trip_days for delete
  using (public.is_trip_editor(trip_id, auth.uid()));

-- activities (need trip_id via join to trip_days)
create policy "Members can view activities"
  on public.activities for select
  using (exists(
    select 1 from public.trip_days td
    where td.id = day_id and public.is_trip_member(td.trip_id, auth.uid())
  ));

create policy "Editors can insert activities"
  on public.activities for insert
  with check (exists(
    select 1 from public.trip_days td
    where td.id = day_id and public.is_trip_editor(td.trip_id, auth.uid())
  ));

create policy "Editors can update activities"
  on public.activities for update
  using (exists(
    select 1 from public.trip_days td
    where td.id = day_id and public.is_trip_editor(td.trip_id, auth.uid())
  ));

create policy "Editors can delete activities"
  on public.activities for delete
  using (exists(
    select 1 from public.trip_days td
    where td.id = day_id and public.is_trip_editor(td.trip_id, auth.uid())
  ));

-- checklist_items
create policy "Members can view checklist items"
  on public.checklist_items for select
  using (public.is_trip_member(trip_id, auth.uid()));

create policy "Editors can insert checklist items"
  on public.checklist_items for insert
  with check (public.is_trip_editor(trip_id, auth.uid()));

create policy "Editors can update checklist items"
  on public.checklist_items for update
  using (public.is_trip_editor(trip_id, auth.uid()));

create policy "Editors can delete checklist items"
  on public.checklist_items for delete
  using (public.is_trip_editor(trip_id, auth.uid()));

-- cost_items
create policy "Members can view cost items"
  on public.cost_items for select
  using (public.is_trip_member(trip_id, auth.uid()));

create policy "Editors can insert cost items"
  on public.cost_items for insert
  with check (public.is_trip_editor(trip_id, auth.uid()));

create policy "Editors can update cost items"
  on public.cost_items for update
  using (public.is_trip_editor(trip_id, auth.uid()));

create policy "Editors can delete cost items"
  on public.cost_items for delete
  using (public.is_trip_editor(trip_id, auth.uid()));

-- trip_sections
create policy "Members can view trip sections"
  on public.trip_sections for select
  using (public.is_trip_member(trip_id, auth.uid()));

create policy "Editors can update trip sections"
  on public.trip_sections for update
  using (public.is_trip_editor(trip_id, auth.uid()));

-- RLS: activity_comments
create policy "Members can view comments"
  on public.activity_comments for select
  using (exists(
    select 1 from public.activities a
    join public.trip_days td on td.id = a.day_id
    where a.id = activity_id and public.is_trip_member(td.trip_id, auth.uid())
  ));

create policy "Members can insert comments"
  on public.activity_comments for insert
  with check (
    user_id = auth.uid() and
    exists(
      select 1 from public.activities a
      join public.trip_days td on td.id = a.day_id
      where a.id = activity_id and public.is_trip_member(td.trip_id, auth.uid())
    )
  );

create policy "Users can delete own comments"
  on public.activity_comments for delete
  using (user_id = auth.uid());

-- RLS: activity_votes
create policy "Members can view votes"
  on public.activity_votes for select
  using (exists(
    select 1 from public.activities a
    join public.trip_days td on td.id = a.day_id
    where a.id = activity_id and public.is_trip_member(td.trip_id, auth.uid())
  ));

create policy "Members can insert votes"
  on public.activity_votes for insert
  with check (
    user_id = auth.uid() and
    exists(
      select 1 from public.activities a
      join public.trip_days td on td.id = a.day_id
      where a.id = activity_id and public.is_trip_member(td.trip_id, auth.uid())
    )
  );

create policy "Users can update own votes"
  on public.activity_votes for update
  using (user_id = auth.uid());

create policy "Users can delete own votes"
  on public.activity_votes for delete
  using (user_id = auth.uid());

-- Update trips RLS: editors can update trips they belong to
create policy "Editors can update trips they belong to"
  on public.trips for update
  using (
    exists(select 1 from public.trip_members where trip_id = id and user_id = auth.uid() and role in ('editor', 'admin') and accepted_at is not null)
  );
```

**Step 2: Apply the migration**

Run: `npx supabase db push` (or apply via Supabase dashboard)
Expected: Migration applies successfully, all tables and policies created.

**Step 3: Commit**

```bash
git add supabase/migrations/005_collaboration.sql
git commit -m "feat: add collaboration tables, RLS policies, and helper functions"
```

---

### Task 2: TypeScript Types

**Files:**
- Modify: `lib/types/database.ts`

**Step 1: Add new types to database.ts**

Add these types after the existing `TripMember` interface:

```typescript
export interface TripInvitation {
  id: string;
  trip_id: string;
  invited_by: string;
  email: string;
  role: "viewer" | "editor";
  token: string;
  status: "pending" | "accepted" | "revoked";
  created_at: string;
  accepted_at: string | null;
}

export interface ActivityComment {
  id: string;
  activity_id: string;
  user_id: string;
  content: string;
  created_at: string;
}

export interface ActivityVote {
  id: string;
  activity_id: string;
  user_id: string;
  vote: boolean;
  created_at: string;
}

export interface ActivityCommentWithProfile extends ActivityComment {
  profile: Pick<Profile, "display_name" | "avatar_url">;
}

export interface ActivityVoteSummary {
  activity_id: string;
  interested: number;
  not_interested: number;
  user_vote: boolean | null;
}

export type TripRole = "owner" | "editor" | "viewer";

export interface TripMemberWithProfile extends TripMember {
  profile: Pick<Profile, "display_name" | "avatar_url">;
}
```

**Step 2: Commit**

```bash
git add lib/types/database.ts
git commit -m "feat: add collaboration TypeScript types"
```

---

### Task 3: Install Resend + Email Utility

**Files:**
- Create: `lib/email.ts`

**Step 1: Install resend**

Run: `npm install resend`

**Step 2: Create the email utility**

```typescript
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendInviteEmailParams {
  to: string;
  inviterName: string;
  tripTitle: string;
  role: "viewer" | "editor";
  token: string;
}

export async function sendInviteEmail({
  to,
  inviterName,
  tripTitle,
  role,
  token,
}: SendInviteEmailParams) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const inviteUrl = `${baseUrl}/invite/${token}`;

  const roleLabel = role === "editor" ? "an editor" : "a viewer";

  await resend.emails.send({
    from: "Roteero <noreply@roteero.com>",
    to,
    subject: `${inviterName} invited you to collaborate on "${tripTitle}"`,
    html: `
      <div style="font-family: 'DM Sans', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px;">
        <h1 style="font-family: 'Playfair Display', serif; font-size: 24px; color: #1a1a1a; margin-bottom: 16px;">
          You're invited!
        </h1>
        <p style="font-size: 16px; color: #4a4a4a; line-height: 1.6;">
          <strong>${inviterName}</strong> has invited you as <strong>${roleLabel}</strong> on the trip <strong>"${tripTitle}"</strong>.
        </p>
        <a href="${inviteUrl}" style="display: inline-block; margin-top: 24px; padding: 12px 32px; background-color: #1a1a1a; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 500;">
          Accept Invitation
        </a>
        <p style="font-size: 13px; color: #999; margin-top: 24px;">
          This invitation expires in 7 days. If you didn't expect this email, you can ignore it.
        </p>
      </div>
    `,
  });
}
```

**Step 3: Commit**

```bash
git add lib/email.ts package.json package-lock.json
git commit -m "feat: add Resend email utility for collaboration invites"
```

---

### Task 4: Server Actions — Invitation Management

**Files:**
- Create: `lib/actions/collaboration.ts`

**Step 1: Create the collaboration server actions**

```typescript
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sendInviteEmail } from "@/lib/email";

const inviteSchema = z.object({
  tripId: z.string().uuid(),
  email: z.string().email(),
  role: z.enum(["viewer", "editor"]),
});

export async function sendInvitation(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = inviteSchema.safeParse({
    tripId: formData.get("tripId"),
    email: formData.get("email"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    throw new Error("Invalid invitation data");
  }

  const { tripId, email, role } = parsed.data;

  // Verify user owns the trip
  const { data: trip } = await supabase
    .from("trips")
    .select("id, title, owner_id")
    .eq("id", tripId)
    .eq("owner_id", user.id)
    .single();

  if (!trip) throw new Error("Trip not found");

  // Check if already a member
  const { data: existingMember } = await supabase
    .from("trip_members")
    .select("id")
    .eq("trip_id", tripId)
    .eq("user_id", (
      await supabase.from("profiles").select("id").eq("id", user.id).single()
    ).data?.id ?? "")
    .maybeSingle();

  // Upsert invitation (revoke old one if exists, create new)
  const { data: existing } = await supabase
    .from("trip_invitations")
    .select("id")
    .eq("trip_id", tripId)
    .eq("email", email)
    .eq("status", "pending")
    .maybeSingle();

  if (existing) {
    await supabase
      .from("trip_invitations")
      .update({ status: "revoked" })
      .eq("id", existing.id);
  }

  const { data: invitation, error } = await supabase
    .from("trip_invitations")
    .insert({
      trip_id: tripId,
      invited_by: user.id,
      email,
      role,
    })
    .select("token")
    .single();

  if (error || !invitation) {
    throw new Error(error?.message ?? "Failed to create invitation");
  }

  // Get inviter name
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .single();

  await sendInviteEmail({
    to: email,
    inviterName: profile?.display_name ?? "Someone",
    tripTitle: trip.title,
    role,
    token: invitation.token,
  });

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function revokeInvitation(invitationId: string, tripId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase
    .from("trip_invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId);

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function removeMember(memberId: string, tripId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.from("trip_members").delete().eq("id", memberId);

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function acceptInvitation(token: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Find the invitation
  const { data: invitation } = await supabase
    .from("trip_invitations")
    .select("*")
    .eq("token", token)
    .eq("status", "pending")
    .single();

  if (!invitation) {
    throw new Error("Invalid or expired invitation");
  }

  // Check expiry (7 days)
  const createdAt = new Date(invitation.created_at);
  const now = new Date();
  const daysDiff = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
  if (daysDiff > 7) {
    throw new Error("Invitation has expired");
  }

  // Check if already a member
  const { data: existingMember } = await supabase
    .from("trip_members")
    .select("id")
    .eq("trip_id", invitation.trip_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingMember) {
    // Already a member, just mark invitation as accepted
    await supabase
      .from("trip_invitations")
      .update({ status: "accepted", accepted_at: new Date().toISOString() })
      .eq("id", invitation.id);

    redirect(`/trips/${invitation.trip_id}/edit`);
  }

  // Add as member
  const { error: memberError } = await supabase.from("trip_members").insert({
    trip_id: invitation.trip_id,
    user_id: user.id,
    role: invitation.role,
    accepted_at: new Date().toISOString(),
  });

  if (memberError) throw new Error("Failed to join trip");

  // Mark invitation as accepted
  await supabase
    .from("trip_invitations")
    .update({ status: "accepted", accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);

  redirect(`/trips/${invitation.trip_id}/edit`);
}
```

**Step 2: Commit**

```bash
git add lib/actions/collaboration.ts
git commit -m "feat: add collaboration server actions (invite, revoke, remove, accept)"
```

---

### Task 5: Server Actions — Comments and Votes

**Files:**
- Create: `lib/actions/feedback.ts`

**Step 1: Create feedback server actions**

```typescript
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const commentSchema = z.object({
  activityId: z.string().uuid(),
  content: z.string().min(1).max(1000),
});

export async function addComment(activityId: string, content: string, tripId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = commentSchema.safeParse({ activityId, content });
  if (!parsed.success) throw new Error("Invalid comment");

  const { error } = await supabase.from("activity_comments").insert({
    activity_id: activityId,
    user_id: user.id,
    content,
  });

  if (error) throw new Error("Failed to add comment");

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function deleteComment(commentId: string, tripId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.from("activity_comments").delete().eq("id", commentId);

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function toggleVote(activityId: string, vote: boolean, tripId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Check if vote exists
  const { data: existing } = await supabase
    .from("activity_votes")
    .select("id, vote")
    .eq("activity_id", activityId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    if (existing.vote === vote) {
      // Same vote = remove it (toggle off)
      await supabase.from("activity_votes").delete().eq("id", existing.id);
    } else {
      // Different vote = update it
      await supabase.from("activity_votes").update({ vote }).eq("id", existing.id);
    }
  } else {
    // New vote
    await supabase.from("activity_votes").insert({
      activity_id: activityId,
      user_id: user.id,
      vote,
    });
  }

  revalidatePath(`/trips/${tripId}/edit`);
}
```

**Step 2: Commit**

```bash
git add lib/actions/feedback.ts
git commit -m "feat: add activity comment and vote server actions"
```

---

### Task 6: Role Helper Utility

**Files:**
- Create: `lib/roles.ts`

**Step 1: Create role utility**

```typescript
import { createClient } from "@/lib/supabase/server";
import type { TripRole } from "@/lib/types/database";

export async function getUserTripRole(
  tripId: string,
  userId: string
): Promise<TripRole | null> {
  const supabase = await createClient();

  // Check if owner
  const { data: trip } = await supabase
    .from("trips")
    .select("owner_id")
    .eq("id", tripId)
    .single();

  if (!trip) return null;
  if (trip.owner_id === userId) return "owner";

  // Check membership
  const { data: member } = await supabase
    .from("trip_members")
    .select("role")
    .eq("trip_id", tripId)
    .eq("user_id", userId)
    .not("accepted_at", "is", null)
    .maybeSingle();

  if (!member) return null;
  if (member.role === "editor" || member.role === "admin") return "editor";
  return "viewer";
}
```

**Step 2: Commit**

```bash
git add lib/roles.ts
git commit -m "feat: add getUserTripRole helper"
```

---

### Task 7: Invite Acceptance Page

**Files:**
- Create: `app/(app)/invite/[token]/page.tsx`

**Step 1: Create the invite acceptance page**

```typescript
import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { acceptInvitation } from "@/lib/actions/collaboration";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function InvitePage({ params }: Props) {
  const { token } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // Redirect to login with return URL
    redirect(`/en/login?next=/invite/${token}`);
  }

  // Validate the token exists and is pending
  const { data: invitation } = await supabase
    .from("trip_invitations")
    .select("*, trips(title)")
    .eq("token", token)
    .eq("status", "pending")
    .single();

  if (!invitation) {
    notFound();
  }

  // Check expiry
  const createdAt = new Date(invitation.created_at);
  const now = new Date();
  const daysDiff = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
  if (daysDiff > 7) {
    notFound();
  }

  // Auto-accept: call the server action
  await acceptInvitation(token);

  // acceptInvitation redirects on success, so this is a fallback
  redirect("/dashboard");
}
```

**Step 2: Update middleware to allow `/invite` routes for authenticated users**

In `lib/supabase/middleware.ts`, add `/invite` to the protected paths array:

```typescript
const protectedPaths = ["/dashboard", "/trips", "/invite"];
```

**Step 3: Handle the `?next=` parameter in login flow**

In `app/auth/callback/route.ts`, check for a `next` parameter and redirect there after auth:

Read the current callback route and add the `next` redirect logic. The callback should check for a `next` query parameter stored in a cookie or passed through the OAuth flow.

**Step 4: Commit**

```bash
git add app/(app)/invite/[token]/page.tsx lib/supabase/middleware.ts app/auth/callback/route.ts
git commit -m "feat: add invite acceptance page with auth redirect flow"
```

---

### Task 8: Members Management UI — Trip Editor Sidebar

**Files:**
- Create: `components/trip-editor/MembersSection.tsx`
- Modify: `components/trip-editor/TripEditorSidebar.tsx`

**Step 1: Create MembersSection component**

```typescript
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserPlus, X, RotateCw, Crown, Pencil, Eye } from "lucide-react";
import { sendInvitation, revokeInvitation, removeMember } from "@/lib/actions/collaboration";
import type { TripInvitation, TripMemberWithProfile } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";

interface Props {
  tripId: string;
  members: TripMemberWithProfile[];
  pendingInvitations: TripInvitation[];
}

export default function MembersSection({ tripId, members, pendingInvitations }: Props) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"viewer" | "editor">("viewer");
  const [sending, setSending] = useState(false);
  const { t } = useTranslation();

  const handleInvite = async (formData: FormData) => {
    setSending(true);
    try {
      await sendInvitation(formData);
      setEmail("");
    } finally {
      setSending(false);
    }
  };

  const roleIcon = (r: string) => {
    if (r === "editor" || r === "admin") return <Pencil className="w-3 h-3" />;
    return <Eye className="w-3 h-3" />;
  };

  return (
    <div className="space-y-4">
      <h3 className="font-display font-bold text-sm text-foreground">
        {t("collaboration.members")}
      </h3>

      {/* Invite form */}
      <form action={handleInvite} className="space-y-2">
        <input type="hidden" name="tripId" value={tripId} />
        <input type="hidden" name="role" value={role} />
        <div className="flex gap-2">
          <Input
            name="email"
            type="email"
            placeholder={t("collaboration.emailPlaceholder")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="font-body text-sm flex-1"
            required
          />
          <Select value={role} onValueChange={(v) => setRole(v as "viewer" | "editor")}>
            <SelectTrigger className="w-24 font-body text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="viewer">{t("collaboration.viewer")}</SelectItem>
              <SelectItem value="editor">{t("collaboration.editor")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          type="submit"
          size="sm"
          className="w-full font-body"
          disabled={sending || !email}
        >
          <UserPlus className="w-4 h-4 mr-1" />
          {sending ? t("collaboration.sending") : t("collaboration.invite")}
        </Button>
      </form>

      {/* Current members */}
      {members.length > 0 && (
        <div className="space-y-2">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between py-1.5 px-2 rounded-md bg-muted/50"
            >
              <div className="flex items-center gap-2 min-w-0">
                {member.profile?.avatar_url ? (
                  <img
                    src={member.profile.avatar_url}
                    alt=""
                    className="w-6 h-6 rounded-full shrink-0"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-muted shrink-0" />
                )}
                <span className="font-body text-sm truncate">
                  {member.profile?.display_name ?? t("collaboration.unknown")}
                </span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  {roleIcon(member.role)}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 shrink-0"
                onClick={() => removeMember(member.id, tripId)}
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Pending invitations */}
      {pendingInvitations.length > 0 && (
        <div className="space-y-2">
          <p className="font-body text-xs text-muted-foreground">
            {t("collaboration.pending")}
          </p>
          {pendingInvitations.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center justify-between py-1.5 px-2 rounded-md border border-dashed"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-body text-sm truncate">{inv.email}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  {roleIcon(inv.role)}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 shrink-0"
                onClick={() => revokeInvitation(inv.id, tripId)}
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

**Step 2: Integrate MembersSection into TripEditorSidebar**

Add to `TripEditorSidebar.tsx` props and render `MembersSection` between the Share section and the Delete button, wrapped in a `<Separator />`. The sidebar needs new props: `members`, `pendingInvitations`, and `role`. Only show MembersSection when `role === "owner"`. Hide the delete button when `role !== "owner"`.

**Step 3: Commit**

```bash
git add components/trip-editor/MembersSection.tsx components/trip-editor/TripEditorSidebar.tsx
git commit -m "feat: add members management UI to trip editor sidebar"
```

---

### Task 9: Activity Feedback UI (Votes + Comments)

**Files:**
- Create: `components/trip-editor/ActivityFeedback.tsx`
- Modify: the activity card component (wherever activities are rendered in the editor)

**Step 1: Create ActivityFeedback component**

```typescript
"use client";

import { useState } from "react";
import { ThumbsUp, ThumbsDown, MessageCircle, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toggleVote, addComment, deleteComment } from "@/lib/actions/feedback";
import type { ActivityCommentWithProfile, ActivityVoteSummary } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";

interface Props {
  activityId: string;
  tripId: string;
  voteSummary: ActivityVoteSummary;
  comments: ActivityCommentWithProfile[];
  currentUserId: string;
}

export default function ActivityFeedback({
  activityId,
  tripId,
  voteSummary,
  comments,
  currentUserId,
}: Props) {
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { t } = useTranslation();

  const handleVote = async (vote: boolean) => {
    await toggleVote(activityId, vote, tripId);
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    setSubmitting(true);
    try {
      await addComment(activityId, newComment.trim(), tripId);
      setNewComment("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-2 pt-2 border-t border-border/50">
      <div className="flex items-center gap-3">
        {/* Vote buttons */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className={`h-7 px-2 ${voteSummary.user_vote === true ? "text-green-600 bg-green-50" : ""}`}
            onClick={() => handleVote(true)}
          >
            <ThumbsUp className="w-3.5 h-3.5 mr-1" />
            <span className="text-xs">{voteSummary.interested}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={`h-7 px-2 ${voteSummary.user_vote === false ? "text-red-600 bg-red-50" : ""}`}
            onClick={() => handleVote(false)}
          >
            <ThumbsDown className="w-3.5 h-3.5 mr-1" />
            <span className="text-xs">{voteSummary.not_interested}</span>
          </Button>
        </div>

        {/* Comments toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2"
          onClick={() => setShowComments(!showComments)}
        >
          <MessageCircle className="w-3.5 h-3.5 mr-1" />
          <span className="text-xs">{comments.length}</span>
        </Button>
      </div>

      {/* Comments section */}
      {showComments && (
        <div className="mt-2 space-y-2">
          {comments.map((comment) => (
            <div key={comment.id} className="flex items-start gap-2 py-1">
              {comment.profile?.avatar_url ? (
                <img
                  src={comment.profile.avatar_url}
                  alt=""
                  className="w-5 h-5 rounded-full shrink-0 mt-0.5"
                />
              ) : (
                <div className="w-5 h-5 rounded-full bg-muted shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-body text-xs font-medium">
                    {comment.profile?.display_name ?? "?"}
                  </span>
                  <span className="font-body text-[10px] text-muted-foreground">
                    {new Date(comment.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="font-body text-sm text-foreground">{comment.content}</p>
              </div>
              {comment.user_id === currentUserId && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-5 w-5 p-0 shrink-0"
                  onClick={() => deleteComment(comment.id, tripId)}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              )}
            </div>
          ))}

          {/* Add comment input */}
          <div className="flex gap-1.5">
            <Input
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={t("collaboration.addComment")}
              className="font-body text-sm h-8"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleAddComment();
                }
              }}
            />
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 shrink-0"
              disabled={submitting || !newComment.trim()}
              onClick={handleAddComment}
            >
              <Send className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
```

**Step 2: Integrate ActivityFeedback into the activity card**

Find where activities are rendered in the trip editor (likely in `components/trip-editor/ScheduleEditor.tsx` or similar). Add `<ActivityFeedback />` at the bottom of each activity card. Pass the required props (vote summary, comments, currentUserId). Only render when the user is a trip member (owner, editor, or viewer).

**Step 3: Commit**

```bash
git add components/trip-editor/ActivityFeedback.tsx
git commit -m "feat: add activity feedback UI (votes + comments)"
```

---

### Task 10: Update Trip Edit Page — Role-Aware Data Loading

**Files:**
- Modify: `app/(app)/trips/[id]/edit/page.tsx`

**Step 1: Update the trip edit page to support members**

Replace the owner-only check with role-based access:

```typescript
// Instead of:
// .eq("owner_id", user.id)
// Use getUserTripRole:

import { getUserTripRole } from "@/lib/roles";

const role = await getUserTripRole(id, user.id);
if (!role) notFound();

// Fetch trip without owner check (RLS handles access)
const { data: trip } = await supabase
  .from("trips")
  .select("*")
  .eq("id", id)
  .single();

if (!trip) notFound();
```

Add fetching for members, invitations, comments, and votes in the existing `Promise.all`:

```typescript
const [sectionsRes, daysRes, checklistRes, costsRes, membersRes, invitationsRes] =
  await Promise.all([
    // ... existing queries ...
    supabase
      .from("trip_members")
      .select("*, profile:profiles(display_name, avatar_url)")
      .eq("trip_id", id)
      .not("accepted_at", "is", null),
    supabase
      .from("trip_invitations")
      .select("*")
      .eq("trip_id", id)
      .eq("status", "pending"),
  ]);
```

For each activity, also fetch vote summaries and comments:

```typescript
for (const day of days) {
  // ... existing activity fetch ...
  for (const activity of day.activities) {
    const [votesRes, commentsRes] = await Promise.all([
      supabase
        .from("activity_votes")
        .select("vote")
        .eq("activity_id", activity.id),
      supabase
        .from("activity_comments")
        .select("*, profile:profiles(display_name, avatar_url)")
        .eq("activity_id", activity.id)
        .order("created_at", { ascending: false }),
    ]);

    const votes = votesRes.data ?? [];
    const userVote = votes.find((v) => /* match user id */);

    activity.voteSummary = {
      activity_id: activity.id,
      interested: votes.filter((v) => v.vote === true).length,
      not_interested: votes.filter((v) => v.vote === false).length,
      user_vote: userVote?.vote ?? null,
    };
    activity.comments = commentsRes.data ?? [];
  }
}
```

Pass `role`, `members`, `pendingInvitations`, and `currentUserId` to child components.

**Step 2: Make editing components role-aware**

- Pass `role` prop to `TripEditorSidebar` and all editor sections
- Conditionally disable editing controls when `role === "viewer"`
- Hide delete/manage members when `role !== "owner"`

**Step 3: Commit**

```bash
git add app/(app)/trips/[id]/edit/page.tsx
git commit -m "feat: make trip edit page role-aware with member data loading"
```

---

### Task 11: Dashboard — Shared Trips Section

**Files:**
- Modify: `app/(app)/dashboard/page.tsx`

**Step 1: Fetch shared trips**

Add a second query for trips where the user is a member:

```typescript
const { data: sharedTrips } = await supabase
  .from("trip_members")
  .select("trip:trips(*), role")
  .eq("user_id", user!.id)
  .not("accepted_at", "is", null);
```

**Step 2: Render "Shared with me" section**

Add a new section below "My Trips":

```typescript
{sharedTrips && sharedTrips.length > 0 && (
  <>
    <h2 className="font-display font-bold text-xl text-foreground mt-10 mb-4">
      {t("dashboard.sharedWithMe")}
    </h2>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sharedTrips.map((item) => (
        <TripCard key={item.trip.id} trip={item.trip} badge={item.role} />
      ))}
    </div>
  </>
)}
```

**Step 3: Update TripCard to accept optional role badge prop**

Add an optional `badge` prop that shows "Editor" or "Viewer" badge on shared trips.

**Step 4: Commit**

```bash
git add app/(app)/dashboard/page.tsx components/TripCard.tsx
git commit -m "feat: add shared trips section to dashboard"
```

---

### Task 12: Internationalization Strings

**Files:**
- Modify: `lib/i18n/locales/en.json`
- Modify: `lib/i18n/locales/pt-BR.json`

**Step 1: Add English strings**

```json
{
  "collaboration.members": "Members",
  "collaboration.emailPlaceholder": "Email address",
  "collaboration.viewer": "Viewer",
  "collaboration.editor": "Editor",
  "collaboration.invite": "Send Invite",
  "collaboration.sending": "Sending...",
  "collaboration.pending": "Pending invitations",
  "collaboration.unknown": "Unknown",
  "collaboration.addComment": "Add a comment...",
  "collaboration.interested": "Interested",
  "collaboration.notInterested": "Not interested",
  "dashboard.sharedWithMe": "Shared with me",
  "collaboration.roleEditor": "Editor",
  "collaboration.roleViewer": "Viewer"
}
```

**Step 2: Add Portuguese strings**

```json
{
  "collaboration.members": "Membros",
  "collaboration.emailPlaceholder": "Endereço de email",
  "collaboration.viewer": "Visualizador",
  "collaboration.editor": "Editor",
  "collaboration.invite": "Enviar Convite",
  "collaboration.sending": "Enviando...",
  "collaboration.pending": "Convites pendentes",
  "collaboration.unknown": "Desconhecido",
  "collaboration.addComment": "Adicione um comentário...",
  "collaboration.interested": "Interessado",
  "collaboration.notInterested": "Não interessado",
  "dashboard.sharedWithMe": "Compartilhados comigo",
  "collaboration.roleEditor": "Editor",
  "collaboration.roleViewer": "Visualizador"
}
```

**Step 3: Commit**

```bash
git add lib/i18n/locales/en.json lib/i18n/locales/pt-BR.json
git commit -m "feat: add collaboration i18n strings (en + pt-BR)"
```

---

### Task 13: Update Feature Flag

**Files:**
- This is a database change (update `plan_features` table)

**Step 1: Update collaboration feature to be available for free plan**

Either via a migration or Supabase dashboard:

```sql
update public.plan_features
set value = 'true'
where feature_key = 'collaboration'
and plan_id = (select id from public.plans where name = 'free');
```

**Step 2: Commit if using migration file**

```bash
git add supabase/migrations/006_enable_free_collaboration.sql
git commit -m "feat: enable collaboration for free plan"
```

---

### Task 14: End-to-End Smoke Test

**Step 1: Manual test checklist**

1. As owner: create a trip, go to trip editor, see Members section in sidebar
2. Enter an email + select "editor" role → click Invite → verify email sent (check Resend dashboard)
3. Open invite link in incognito → should redirect to login → sign up → auto-accept → see trip
4. As editor: verify can edit schedule, checklist, costs. Verify cannot delete trip or manage members.
5. Invite another user as "viewer" → verify they can only view, vote, and comment
6. As viewer: vote on an activity (thumbs up) → verify count updates
7. As viewer: add a comment on an activity → verify it appears
8. As owner: check dashboard → see trip in "My Trips"
9. As editor/viewer: check dashboard → see trip in "Shared with me" with role badge
10. As owner: revoke a pending invitation → verify it disappears
11. As owner: remove a member → verify they lose access

**Step 2: Commit any fixes from testing**
