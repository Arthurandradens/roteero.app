# Roteero.app Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Transform the static Floripa Bound trip site into roteero.app — a freemium SaaS where users create, manage, and share trip itineraries.

**Architecture:** Next.js 15 App Router + Supabase (Auth, Postgres, RLS). The current trip view components become the public share view (`/t/[slug]`). New pages: landing, login, dashboard, trip editor. Supabase handles auth (Google/GitHub) and all data persistence.

**Tech Stack:** Next.js 15, React 18, Supabase (`@supabase/supabase-js`, `@supabase/ssr`), shadcn/ui, Tailwind CSS, Zod, React Hook Form

---

## Phase 1: Foundation (Supabase + Auth)

### Task 1: Install Supabase dependencies

**Files:**
- Modify: `package.json`

**Step 1: Install packages**

Run:
```bash
npm install @supabase/supabase-js @supabase/ssr
```

**Step 2: Create environment file**

Create: `.env.local`
```
NEXT_PUBLIC_SUPABASE_URL=<your-supabase-project-url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>
```

**Step 3: Add `.env.local` to `.gitignore`**

Verify `.env.local` is already in `.gitignore`. If not, add it.

**Step 4: Create `.env.example`**

Create: `.env.example`
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

**Step 5: Commit**

```bash
git add package.json package-lock.json .gitignore .env.example
git commit -m "chore: add supabase dependencies"
```

---

### Task 2: Create Supabase client utilities

**Files:**
- Create: `lib/supabase/client.ts`
- Create: `lib/supabase/server.ts`
- Create: `lib/supabase/middleware.ts`

**Step 1: Create browser client**

Create `lib/supabase/client.ts`:
```ts
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

**Step 2: Create server client**

Create `lib/supabase/server.ts`:
```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing sessions.
          }
        },
      },
    }
  );
}
```

**Step 3: Create middleware helper**

Create `lib/supabase/middleware.ts`:
```ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Protected routes: redirect to /login if not authenticated
  const protectedPaths = ["/dashboard", "/trips"];
  const isProtected = protectedPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path)
  );

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Redirect logged-in users from / and /login to /dashboard
  const authRedirectPaths = ["/login"];
  const isAuthRedirect = authRedirectPaths.includes(request.nextUrl.pathname);
  const isRoot = request.nextUrl.pathname === "/";

  if ((isAuthRedirect || isRoot) && user) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
```

**Step 4: Create Next.js middleware**

Create `middleware.ts` (project root):
```ts
import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static, _next/image, favicon.ico, public assets
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

**Step 5: Commit**

```bash
git add lib/supabase/ middleware.ts
git commit -m "feat: add supabase client utilities and auth middleware"
```

---

### Task 3: Create Supabase database schema

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`

**Step 1: Write the migration SQL**

Create `supabase/migrations/001_initial_schema.sql`:
```sql
-- Profiles (extends auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text,
  avatar_url text,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', '')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trips
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  destination text not null default '',
  start_date date,
  end_date date,
  share_slug text unique not null default encode(gen_random_bytes(6), 'hex'),
  is_public boolean not null default true,
  cover_image_url text,
  created_at timestamptz not null default now()
);

alter table public.trips enable row level security;

create policy "Owner can do everything with own trips"
  on public.trips for all
  using (auth.uid() = owner_id);

create policy "Anyone can view public trips"
  on public.trips for select
  using (is_public = true);

-- Trip members (future use — schema only)
create table public.trip_members (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  role text not null default 'viewer' check (role in ('viewer', 'editor', 'admin')),
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique(trip_id, user_id)
);

alter table public.trip_members enable row level security;
-- No active policies yet — table exists for future collab feature

-- Trip sections
create table public.trip_sections (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  type text not null check (type in ('schedule', 'checklist', 'cost')),
  enabled boolean not null default true,
  position integer not null default 0,
  unique(trip_id, type)
);

alter table public.trip_sections enable row level security;

create policy "Owner can manage trip sections"
  on public.trip_sections for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_sections.trip_id
      and trips.owner_id = auth.uid()
    )
  );

create policy "Anyone can view sections of public trips"
  on public.trip_sections for select
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_sections.trip_id
      and trips.is_public = true
    )
  );

-- Trip days
create table public.trip_days (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  date date,
  label text not null default '',
  position integer not null default 0
);

alter table public.trip_days enable row level security;

create policy "Owner can manage trip days"
  on public.trip_days for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_days.trip_id
      and trips.owner_id = auth.uid()
    )
  );

create policy "Anyone can view days of public trips"
  on public.trip_days for select
  using (
    exists (
      select 1 from public.trips
      where trips.id = trip_days.trip_id
      and trips.is_public = true
    )
  );

-- Activities
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  day_id uuid references public.trip_days(id) on delete cascade not null,
  time text not null default '',
  title text not null default '',
  location text not null default '',
  description text not null default '',
  maps_query text not null default '',
  position integer not null default 0
);

alter table public.activities enable row level security;

create policy "Owner can manage activities"
  on public.activities for all
  using (
    exists (
      select 1 from public.trip_days
      join public.trips on trips.id = trip_days.trip_id
      where trip_days.id = activities.day_id
      and trips.owner_id = auth.uid()
    )
  );

create policy "Anyone can view activities of public trips"
  on public.activities for select
  using (
    exists (
      select 1 from public.trip_days
      join public.trips on trips.id = trip_days.trip_id
      where trip_days.id = activities.day_id
      and trips.is_public = true
    )
  );

-- Checklist items
create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  label text not null default '',
  emoji text not null default '',
  position integer not null default 0
);

alter table public.checklist_items enable row level security;

create policy "Owner can manage checklist items"
  on public.checklist_items for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = checklist_items.trip_id
      and trips.owner_id = auth.uid()
    )
  );

create policy "Anyone can view checklist of public trips"
  on public.checklist_items for select
  using (
    exists (
      select 1 from public.trips
      where trips.id = checklist_items.trip_id
      and trips.is_public = true
    )
  );

-- Cost items
create table public.cost_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  label text not null default '',
  amount numeric not null default 0,
  currency text not null default 'BRL',
  per_person boolean not null default true,
  position integer not null default 0
);

alter table public.cost_items enable row level security;

create policy "Owner can manage cost items"
  on public.cost_items for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = cost_items.trip_id
      and trips.owner_id = auth.uid()
    )
  );

create policy "Anyone can view costs of public trips"
  on public.cost_items for select
  using (
    exists (
      select 1 from public.trips
      where trips.id = cost_items.trip_id
      and trips.is_public = true
    )
  );
```

**Step 2: Run this migration in your Supabase dashboard**

Go to your Supabase project → SQL Editor → paste and run the migration.

Alternatively, if using the Supabase CLI:
```bash
npx supabase db push
```

**Step 3: Configure Google and GitHub OAuth in Supabase dashboard**

- Go to Authentication → Providers
- Enable Google: add Client ID and Secret from Google Cloud Console
- Enable GitHub: add Client ID and Secret from GitHub Developer Settings
- Set redirect URL to: `http://localhost:3000/auth/callback` (dev) and `https://roteero.app/auth/callback` (prod)

**Step 4: Commit**

```bash
git add supabase/
git commit -m "feat: add database schema with RLS policies"
```

---

### Task 4: Create TypeScript types for database

**Files:**
- Create: `lib/types/database.ts`

**Step 1: Create type definitions**

Create `lib/types/database.ts`:
```ts
export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  plan: "free" | "pro";
  created_at: string;
}

export interface Trip {
  id: string;
  owner_id: string;
  title: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
  share_slug: string;
  is_public: boolean;
  cover_image_url: string | null;
  created_at: string;
}

export interface TripMember {
  id: string;
  trip_id: string;
  user_id: string;
  role: "viewer" | "editor" | "admin";
  invited_at: string;
  accepted_at: string | null;
}

export interface TripSection {
  id: string;
  trip_id: string;
  type: "schedule" | "checklist" | "cost";
  enabled: boolean;
  position: number;
}

export interface TripDay {
  id: string;
  trip_id: string;
  date: string | null;
  label: string;
  position: number;
}

export interface Activity {
  id: string;
  day_id: string;
  time: string;
  title: string;
  location: string;
  description: string;
  maps_query: string;
  position: number;
}

export interface ChecklistItem {
  id: string;
  trip_id: string;
  label: string;
  emoji: string;
  position: number;
}

export interface CostItem {
  id: string;
  trip_id: string;
  label: string;
  amount: number;
  currency: string;
  per_person: boolean;
  position: number;
}

// Composite types for fetching full trip data
export interface TripDayWithActivities extends TripDay {
  activities: Activity[];
}

export interface TripFull extends Trip {
  sections: TripSection[];
  days: TripDayWithActivities[];
  checklist_items: ChecklistItem[];
  cost_items: CostItem[];
}
```

**Step 2: Commit**

```bash
git add lib/types/
git commit -m "feat: add TypeScript types for database schema"
```

---

## Phase 2: Auth Pages

### Task 5: Create auth callback route

**Files:**
- Create: `app/auth/callback/route.ts`

**Step 1: Create the callback handler**

Create `app/auth/callback/route.ts`:
```ts
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Auth error — redirect to login with error
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
```

**Step 2: Commit**

```bash
git add app/auth/
git commit -m "feat: add OAuth callback route"
```

---

### Task 6: Create login page

**Files:**
- Create: `app/login/page.tsx`

**Step 1: Create login page with social buttons**

Create `app/login/page.tsx`:
```tsx
"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { MapPin } from "lucide-react";

export default function LoginPage() {
  const supabase = createClient();

  const signInWith = (provider: "google" | "github") => {
    supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-sand-light px-4">
      <div className="w-full max-w-sm space-y-8 text-center">
        {/* Logo */}
        <div>
          <div className="flex items-center justify-center gap-2 mb-4">
            <MapPin className="w-8 h-8 text-primary" />
            <span className="text-3xl font-display font-bold text-foreground">
              roteero
            </span>
          </div>
          <p className="text-muted-foreground font-body">
            Organize your trips, share with friends.
          </p>
        </div>

        {/* Social login buttons */}
        <div className="space-y-3">
          <Button
            onClick={() => signInWith("google")}
            variant="outline"
            className="w-full h-12 font-body text-base"
          >
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </Button>

          <Button
            onClick={() => signInWith("github")}
            variant="outline"
            className="w-full h-12 font-body text-base"
          >
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
            </svg>
            Continue with GitHub
          </Button>
        </div>
      </div>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add app/login/
git commit -m "feat: add login page with Google and GitHub OAuth"
```

---

## Phase 3: Dashboard

### Task 7: Create dashboard page

**Files:**
- Create: `app/dashboard/page.tsx`
- Create: `components/TripCard.tsx`
- Create: `components/DashboardHeader.tsx`

**Step 1: Create dashboard header**

Create `components/DashboardHeader.tsx`:
```tsx
import Link from "next/link";
import { MapPin, Plus, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function DashboardHeader() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url")
    .eq("id", user!.id)
    .single();

  return (
    <header className="border-b border-border bg-card">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2">
          <MapPin className="w-6 h-6 text-primary" />
          <span className="text-xl font-display font-bold text-foreground">
            roteero
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <Link href="/trips/new">
            <Button size="sm" className="font-body">
              <Plus className="w-4 h-4 mr-1" />
              New Trip
            </Button>
          </Link>
          <span className="text-sm text-muted-foreground font-body">
            {profile?.display_name}
          </span>
          <form action="/auth/signout" method="post">
            <Button variant="ghost" size="sm" type="submit">
              <LogOut className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
```

**Step 2: Create trip card component**

Create `components/TripCard.tsx`:
```tsx
import Link from "next/link";
import { Calendar, ExternalLink, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Trip } from "@/lib/types/database";
import { format } from "date-fns";

interface TripCardProps {
  trip: Trip;
}

export default function TripCard({ trip }: TripCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <CardTitle className="font-display text-xl">
          <Link
            href={`/trips/${trip.id}/edit`}
            className="hover:text-primary transition-colors"
          >
            {trip.title}
          </Link>
        </CardTitle>
        {trip.destination && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground font-body">
            <MapPin className="w-3.5 h-3.5" />
            {trip.destination}
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          {trip.start_date && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground font-body">
              <Calendar className="w-3.5 h-3.5" />
              {format(new Date(trip.start_date), "MMM d")}
              {trip.end_date && ` – ${format(new Date(trip.end_date), "MMM d, yyyy")}`}
            </div>
          )}
          {trip.is_public && (
            <Link
              href={`/t/${trip.share_slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-sm text-primary font-body hover:underline"
            >
              Share link <ExternalLink className="w-3 h-3" />
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
```

**Step 3: Create dashboard page**

Create `app/dashboard/page.tsx`:
```tsx
import { createClient } from "@/lib/supabase/server";
import DashboardHeader from "@/components/DashboardHeader";
import TripCard from "@/components/TripCard";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Trip } from "@/lib/types/database";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: trips } = await supabase
    .from("trips")
    .select("*")
    .eq("owner_id", user!.id)
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-sand-light">
      <DashboardHeader />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-display font-bold text-foreground mb-8">
          Your Trips
        </h1>

        {trips && trips.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(trips as Trip[]).map((trip) => (
              <TripCard key={trip.id} trip={trip} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-muted-foreground font-body mb-4">
              No trips yet. Create your first one!
            </p>
            <Link href="/trips/new">
              <Button className="font-body">
                <Plus className="w-4 h-4 mr-1" />
                Create Trip
              </Button>
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
```

**Step 4: Create sign-out route**

Create `app/auth/signout/route.ts`:
```ts
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";

export async function POST() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/", process.env.NEXT_PUBLIC_SUPABASE_URL ? "https://roteero.app" : "http://localhost:3000"));
}
```

Note: The sign-out route needs a better redirect URL approach. We'll use the request origin:

Create `app/auth/signout/route.ts`:
```ts
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/", request.url));
}
```

**Step 5: Commit**

```bash
git add app/dashboard/ components/DashboardHeader.tsx components/TripCard.tsx app/auth/signout/
git commit -m "feat: add dashboard with trip list and sign-out"
```

---

## Phase 4: Trip CRUD

### Task 8: Create new trip page

**Files:**
- Create: `app/trips/new/page.tsx`
- Create: `lib/actions/trips.ts` (server actions)

**Step 1: Create trip server actions**

Create `lib/actions/trips.ts`:
```ts
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { z } from "zod";

const createTripSchema = z.object({
  title: z.string().min(1, "Title is required").max(100),
  destination: z.string().max(200).default(""),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

export async function createTrip(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = createTripSchema.safeParse({
    title: formData.get("title"),
    destination: formData.get("destination"),
    start_date: formData.get("start_date") || undefined,
    end_date: formData.get("end_date") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { data: trip, error } = await supabase
    .from("trips")
    .insert({
      owner_id: user.id,
      title: parsed.data.title,
      destination: parsed.data.destination,
      start_date: parsed.data.start_date || null,
      end_date: parsed.data.end_date || null,
    })
    .select()
    .single();

  if (error) {
    return { error: { _form: [error.message] } };
  }

  // Create default sections
  await supabase.from("trip_sections").insert([
    { trip_id: trip.id, type: "schedule", enabled: true, position: 0 },
    { trip_id: trip.id, type: "checklist", enabled: true, position: 1 },
    { trip_id: trip.id, type: "cost", enabled: true, position: 2 },
  ]);

  redirect(`/trips/${trip.id}/edit`);
}

export async function deleteTrip(tripId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.from("trips").delete().eq("id", tripId).eq("owner_id", user.id);
  redirect("/dashboard");
}
```

**Step 2: Create new trip page**

Create `app/trips/new/page.tsx`:
```tsx
import DashboardHeader from "@/components/DashboardHeader";
import { createTrip } from "@/lib/actions/trips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function NewTripPage() {
  return (
    <div className="min-h-screen bg-sand-light">
      <DashboardHeader />
      <main className="max-w-lg mx-auto px-4 py-10">
        <h1 className="text-3xl font-display font-bold text-foreground mb-8">
          Create a Trip
        </h1>

        <form action={createTrip} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title" className="font-body">Trip Title</Label>
            <Input id="title" name="title" placeholder="Summer in Floripa" required className="font-body" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="destination" className="font-body">Destination</Label>
            <Input id="destination" name="destination" placeholder="Florianópolis, Brazil" className="font-body" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date" className="font-body">Start Date</Label>
              <Input id="start_date" name="start_date" type="date" className="font-body" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end_date" className="font-body">End Date</Label>
              <Input id="end_date" name="end_date" type="date" className="font-body" />
            </div>
          </div>

          <Button type="submit" className="w-full font-body">
            Create Trip
          </Button>
        </form>
      </main>
    </div>
  );
}
```

**Step 3: Commit**

```bash
git add app/trips/new/ lib/actions/
git commit -m "feat: add create trip page with server action"
```

---

### Task 9: Create trip editor page

**Files:**
- Create: `app/trips/[id]/edit/page.tsx`
- Create: `components/trip-editor/TripEditorSidebar.tsx`
- Create: `components/trip-editor/ScheduleEditor.tsx`
- Create: `components/trip-editor/ChecklistEditor.tsx`
- Create: `components/trip-editor/CostEditor.tsx`
- Create: `lib/actions/schedule.ts`
- Create: `lib/actions/checklist.ts`
- Create: `lib/actions/costs.ts`

This is the largest task. The editor has a sidebar for trip settings and section toggles, with the main area showing editable sections.

**Step 1: Create schedule server actions**

Create `lib/actions/schedule.ts`:
```ts
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function addDay(tripId: string, date: string | null, label: string) {
  const supabase = await createClient();
  const { data: maxPos } = await supabase
    .from("trip_days")
    .select("position")
    .eq("trip_id", tripId)
    .order("position", { ascending: false })
    .limit(1)
    .single();

  await supabase.from("trip_days").insert({
    trip_id: tripId,
    date,
    label,
    position: (maxPos?.position ?? -1) + 1,
  });

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function removeDay(dayId: string, tripId: string) {
  const supabase = await createClient();
  await supabase.from("trip_days").delete().eq("id", dayId);
  revalidatePath(`/trips/${tripId}/edit`);
}

export async function addActivity(dayId: string, tripId: string) {
  const supabase = await createClient();
  const { data: maxPos } = await supabase
    .from("activities")
    .select("position")
    .eq("day_id", dayId)
    .order("position", { ascending: false })
    .limit(1)
    .single();

  await supabase.from("activities").insert({
    day_id: dayId,
    time: "",
    title: "",
    location: "",
    description: "",
    maps_query: "",
    position: (maxPos?.position ?? -1) + 1,
  });

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function updateActivity(
  activityId: string,
  tripId: string,
  data: { time?: string; title?: string; location?: string; description?: string; maps_query?: string }
) {
  const supabase = await createClient();
  await supabase.from("activities").update(data).eq("id", activityId);
  revalidatePath(`/trips/${tripId}/edit`);
}

export async function removeActivity(activityId: string, tripId: string) {
  const supabase = await createClient();
  await supabase.from("activities").delete().eq("id", activityId);
  revalidatePath(`/trips/${tripId}/edit`);
}
```

**Step 2: Create checklist server actions**

Create `lib/actions/checklist.ts`:
```ts
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function addChecklistItem(tripId: string) {
  const supabase = await createClient();
  const { data: maxPos } = await supabase
    .from("checklist_items")
    .select("position")
    .eq("trip_id", tripId)
    .order("position", { ascending: false })
    .limit(1)
    .single();

  await supabase.from("checklist_items").insert({
    trip_id: tripId,
    label: "",
    emoji: "",
    position: (maxPos?.position ?? -1) + 1,
  });

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function updateChecklistItem(
  itemId: string,
  tripId: string,
  data: { label?: string; emoji?: string }
) {
  const supabase = await createClient();
  await supabase.from("checklist_items").update(data).eq("id", itemId);
  revalidatePath(`/trips/${tripId}/edit`);
}

export async function removeChecklistItem(itemId: string, tripId: string) {
  const supabase = await createClient();
  await supabase.from("checklist_items").delete().eq("id", itemId);
  revalidatePath(`/trips/${tripId}/edit`);
}
```

**Step 3: Create cost server actions**

Create `lib/actions/costs.ts`:
```ts
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function addCostItem(tripId: string) {
  const supabase = await createClient();
  const { data: maxPos } = await supabase
    .from("cost_items")
    .select("position")
    .eq("trip_id", tripId)
    .order("position", { ascending: false })
    .limit(1)
    .single();

  await supabase.from("cost_items").insert({
    trip_id: tripId,
    label: "",
    amount: 0,
    position: (maxPos?.position ?? -1) + 1,
  });

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function updateCostItem(
  itemId: string,
  tripId: string,
  data: { label?: string; amount?: number; currency?: string; per_person?: boolean }
) {
  const supabase = await createClient();
  await supabase.from("cost_items").update(data).eq("id", itemId);
  revalidatePath(`/trips/${tripId}/edit`);
}

export async function removeCostItem(itemId: string, tripId: string) {
  const supabase = await createClient();
  await supabase.from("cost_items").delete().eq("id", itemId);
  revalidatePath(`/trips/${tripId}/edit`);
}
```

**Step 4: Create section editor components**

These are client components for inline editing. Each renders the relevant data with add/edit/remove capabilities.

Create `components/trip-editor/ScheduleEditor.tsx` — renders trip days with activities, each field inline-editable, add/remove buttons.

Create `components/trip-editor/ChecklistEditor.tsx` — renders checklist items with emoji + label inputs, add/remove buttons.

Create `components/trip-editor/CostEditor.tsx` — renders cost items with label, amount, currency, per-person toggle, add/remove buttons. Shows auto-calculated total.

Create `components/trip-editor/TripEditorSidebar.tsx` — renders trip title/destination/dates as editable fields, section toggles (checkboxes), and a copy-share-link button.

**Step 5: Create the editor page**

Create `app/trips/[id]/edit/page.tsx`:
```tsx
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import DashboardHeader from "@/components/DashboardHeader";
import TripEditorSidebar from "@/components/trip-editor/TripEditorSidebar";
import ScheduleEditor from "@/components/trip-editor/ScheduleEditor";
import ChecklistEditor from "@/components/trip-editor/ChecklistEditor";
import CostEditor from "@/components/trip-editor/CostEditor";
import type { TripSection, TripDayWithActivities, ChecklistItem, CostItem } from "@/lib/types/database";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function TripEditPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Fetch trip with ownership check
  const { data: trip } = await supabase
    .from("trips")
    .select("*")
    .eq("id", id)
    .eq("owner_id", user.id)
    .single();

  if (!trip) notFound();

  // Fetch related data in parallel
  const [sectionsRes, daysRes, checklistRes, costsRes] = await Promise.all([
    supabase.from("trip_sections").select("*").eq("trip_id", id).order("position"),
    supabase.from("trip_days").select("*").eq("trip_id", id).order("position"),
    supabase.from("checklist_items").select("*").eq("trip_id", id).order("position"),
    supabase.from("cost_items").select("*").eq("trip_id", id).order("position"),
  ]);

  const sections = (sectionsRes.data ?? []) as TripSection[];
  const days = (daysRes.data ?? []) as TripDayWithActivities[];
  const checklist = (checklistRes.data ?? []) as ChecklistItem[];
  const costs = (costsRes.data ?? []) as CostItem[];

  // Fetch activities for each day
  for (const day of days) {
    const { data: activities } = await supabase
      .from("activities")
      .select("*")
      .eq("day_id", day.id)
      .order("position");
    day.activities = activities ?? [];
  }

  const enabledSections = new Set(
    sections.filter((s) => s.enabled).map((s) => s.type)
  );

  return (
    <div className="min-h-screen bg-sand-light">
      <DashboardHeader />
      <div className="max-w-6xl mx-auto px-4 py-8 flex gap-8">
        <TripEditorSidebar trip={trip} sections={sections} />
        <main className="flex-1 space-y-8">
          {enabledSections.has("schedule") && (
            <ScheduleEditor tripId={trip.id} days={days} />
          )}
          {enabledSections.has("checklist") && (
            <ChecklistEditor tripId={trip.id} items={checklist} />
          )}
          {enabledSections.has("cost") && (
            <CostEditor tripId={trip.id} items={costs} />
          )}
        </main>
      </div>
    </div>
  );
}
```

**Step 6: Commit**

```bash
git add app/trips/ components/trip-editor/ lib/actions/
git commit -m "feat: add trip editor with schedule, checklist, and cost sections"
```

---

## Phase 5: Public Share View

### Task 10: Create public trip view page

**Files:**
- Create: `app/t/[slug]/page.tsx`
- Refactor: Move current section view components to be reusable with dynamic data

**Step 1: Create data fetching for public view**

Create `app/t/[slug]/page.tsx`:
```tsx
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { TripDayWithActivities, ChecklistItem, CostItem, TripSection } from "@/lib/types/database";

// Reuse the existing visual components but with dynamic data
import HeroSectionView from "@/components/trip-view/HeroSectionView";
import ScheduleSectionView from "@/components/trip-view/ScheduleSectionView";
import ChecklistSectionView from "@/components/trip-view/ChecklistSectionView";
import CostSectionView from "@/components/trip-view/CostSectionView";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: trip } = await supabase
    .from("trips")
    .select("title, destination")
    .eq("share_slug", slug)
    .eq("is_public", true)
    .single();

  if (!trip) return { title: "Trip Not Found" };
  return {
    title: `${trip.title} | roteero`,
    description: `Trip to ${trip.destination}`,
  };
}

export default async function PublicTripPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: trip } = await supabase
    .from("trips")
    .select("*")
    .eq("share_slug", slug)
    .eq("is_public", true)
    .single();

  if (!trip) notFound();

  const [sectionsRes, daysRes, checklistRes, costsRes] = await Promise.all([
    supabase.from("trip_sections").select("*").eq("trip_id", trip.id).order("position"),
    supabase.from("trip_days").select("*").eq("trip_id", trip.id).order("position"),
    supabase.from("checklist_items").select("*").eq("trip_id", trip.id).order("position"),
    supabase.from("cost_items").select("*").eq("trip_id", trip.id).order("position"),
  ]);

  const sections = (sectionsRes.data ?? []) as TripSection[];
  const days = (daysRes.data ?? []) as TripDayWithActivities[];
  const checklist = (checklistRes.data ?? []) as ChecklistItem[];
  const costs = (costsRes.data ?? []) as CostItem[];

  for (const day of days) {
    const { data: activities } = await supabase
      .from("activities")
      .select("*")
      .eq("day_id", day.id)
      .order("position");
    day.activities = activities ?? [];
  }

  const enabledSections = new Set(
    sections.filter((s) => s.enabled).map((s) => s.type)
  );

  return (
    <main>
      <HeroSectionView
        title={trip.title}
        destination={trip.destination}
        startDate={trip.start_date}
        endDate={trip.end_date}
        coverImageUrl={trip.cover_image_url}
      />
      {enabledSections.has("schedule") && (
        <ScheduleSectionView days={days} />
      )}
      {enabledSections.has("checklist") && (
        <ChecklistSectionView items={checklist} />
      )}
      {enabledSections.has("cost") && (
        <CostSectionView items={costs} />
      )}
      <footer className="py-8 text-center text-sm text-muted-foreground font-body bg-background border-t border-border">
        Made with roteero.app
      </footer>
    </main>
  );
}
```

**Step 2: Create view components**

Refactor the existing `HeroSection`, `ScheduleSection`, `ChecklistSection`, and `CostSection` into reusable view components under `components/trip-view/` that accept data as props instead of using hardcoded data. Keep the exact same visual styling.

- Create: `components/trip-view/HeroSectionView.tsx` (based on current `HeroSection.tsx`)
- Create: `components/trip-view/ScheduleSectionView.tsx` (based on current `ScheduleSection.tsx`)
- Create: `components/trip-view/ChecklistSectionView.tsx` (based on current `ChecklistSection.tsx`)
- Create: `components/trip-view/CostSectionView.tsx` (based on current `CostSection.tsx`)

**Step 3: Commit**

```bash
git add app/t/ components/trip-view/
git commit -m "feat: add public trip share view at /t/[slug]"
```

---

## Phase 6: Landing Page & Polish

### Task 11: Create landing page

**Files:**
- Modify: `app/page.tsx` (replace current home with landing page)

**Step 1: Replace home page with marketing landing**

The current `app/page.tsx` renders the static Floripa trip. Replace it with a marketing landing page for roteero.app:

- Hero section with product tagline, CTA to sign up
- Brief feature showcase (create trips, share with friends, track costs)
- CTA to `/login`

Keep using the existing design tokens (fonts, colors).

**Step 2: Commit**

```bash
git add app/page.tsx
git commit -m "feat: replace home page with roteero landing page"
```

---

### Task 12: Create pricing page

**Files:**
- Create: `app/pricing/page.tsx`

**Step 1: Create a simple pricing comparison**

Free vs Pro comparison table. Pro features are listed but marked as "Coming soon". CTA buttons: Free → `/login`, Pro → disabled/coming soon.

**Step 2: Commit**

```bash
git add app/pricing/
git commit -m "feat: add pricing page with free vs pro comparison"
```

---

### Task 13: Update layout and metadata

**Files:**
- Modify: `app/layout.tsx`
- Modify: `next.config.ts`

**Step 1: Update metadata to roteero branding**

Update `app/layout.tsx` metadata:
```ts
export const metadata: Metadata = {
  title: "roteero — Plan trips, share with friends",
  description: "Create beautiful trip itineraries and share them with your travel group.",
};
```

**Step 2: Add Supabase image domain to Next.js config**

Update `next.config.ts` to allow Supabase storage images if needed:
```ts
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
};
```

**Step 3: Commit**

```bash
git add app/layout.tsx next.config.ts
git commit -m "chore: update branding to roteero and configure image domains"
```

---

## Phase 7: Update trip settings and section toggles

### Task 14: Add trip update and section toggle server actions

**Files:**
- Modify: `lib/actions/trips.ts`

**Step 1: Add update trip action**

Add to `lib/actions/trips.ts`:
```ts
export async function updateTrip(
  tripId: string,
  data: { title?: string; destination?: string; start_date?: string | null; end_date?: string | null; is_public?: boolean }
) {
  const supabase = await createClient();
  await supabase.from("trips").update(data).eq("id", tripId);
  revalidatePath(`/trips/${tripId}/edit`);
}

export async function toggleSection(sectionId: string, tripId: string, enabled: boolean) {
  const supabase = await createClient();
  await supabase.from("trip_sections").update({ enabled }).eq("id", sectionId);
  revalidatePath(`/trips/${tripId}/edit`);
}
```

**Step 2: Commit**

```bash
git add lib/actions/trips.ts
git commit -m "feat: add update trip and toggle section actions"
```

---

## Summary

| Phase | Tasks | What it delivers |
|---|---|---|
| 1. Foundation | 1-4 | Supabase setup, clients, DB schema, types |
| 2. Auth | 5-6 | OAuth callback, login page |
| 3. Dashboard | 7 | Trip listing, header, sign-out |
| 4. Trip CRUD | 8-9 | Create trip, full editor with all sections |
| 5. Public View | 10 | Share links at `/t/[slug]` with existing visual design |
| 6. Landing & Polish | 11-13 | Marketing landing, pricing, metadata update |
| 7. Settings | 14 | Trip update and section toggle actions |

**Total: 14 tasks across 7 phases.**

Each phase builds on the previous one. Phase 1-2 must be done first (foundation). Phases 3-5 can be worked on sequentially. Phases 6-7 are polish and can be done in any order.
