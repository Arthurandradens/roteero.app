# Next.js Migration Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Migrate the Floripa trip planner from Vite+React SPA to Next.js App Router.

**Architecture:** Fresh Next.js scaffold with App Router. Move existing components into `components/` at project root. Client components (`"use client"`) for interactive sections (HeroSection, ChecklistSection), server components for static sections (ScheduleSection, CostSection). Fonts via `next/font/google`, metadata via Next.js exports.

**Tech Stack:** Next.js 15, React 18, TypeScript, Tailwind CSS 3, shadcn/ui, next/font

---

### Task 1: Scaffold Next.js project in a temp directory

**Files:**
- Create: `/tmp/floripa-next/` (temporary scaffold)

**Step 1: Create Next.js app in temp location**

```bash
cd /tmp && npx create-next-app@latest floripa-next --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm
```

Expected: New Next.js project created at `/tmp/floripa-next/`

**Step 2: Verify scaffold works**

```bash
cd /tmp/floripa-next && npm run build
```

Expected: Build succeeds

**Step 3: Commit**

```bash
git add -A && git commit -m "chore: scaffold Next.js project"
```

---

### Task 2: Copy Next.js config files into the real project

**Files:**
- Copy from `/tmp/floripa-next/`: `next.config.ts`, `tsconfig.json`, `next-env.d.ts`, `postcss.config.mjs`
- Modify: `package.json` — replace scripts and dependencies

**Step 1: Remove old Vite/React config files**

Delete these files from the project root:
- `vite.config.ts`
- `vitest.config.ts`
- `postcss.config.js`
- `index.html`
- `bun.lockb`
- `src/main.tsx`
- `src/App.tsx`
- `src/App.css`
- `src/vite-env.d.ts`
- `src/pages/Index.tsx`
- `src/pages/NotFound.tsx`
- `src/test/` (entire directory)

```bash
cd /Users/anakin/projects-arthur/floripa-bound
rm -f vite.config.ts vitest.config.ts postcss.config.js index.html bun.lockb
rm -f src/main.tsx src/App.tsx src/App.css src/vite-env.d.ts
rm -rf src/pages src/test
```

**Step 2: Copy Next.js config files**

```bash
cp /tmp/floripa-next/next.config.ts .
cp /tmp/floripa-next/next-env.d.ts .
cp /tmp/floripa-next/postcss.config.mjs .
```

**Step 3: Update `tsconfig.json`**

Replace with the Next.js-generated `tsconfig.json`, but keep `@/*` alias pointing to `./*`:

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

Delete `tsconfig.app.json` and `tsconfig.node.json`:

```bash
rm -f tsconfig.app.json tsconfig.node.json
```

**Step 4: Update `package.json`**

Replace `package.json` with updated dependencies. Key changes:
- Name: `floripa-bound`
- Scripts: `dev`, `build`, `start`, `lint` (Next.js versions)
- Add: `next` dependency
- Remove: `vite`, `@vitejs/plugin-react-swc`, `lovable-tagger`, `vitest`, `jsdom`, `react-router-dom`, `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers`, `eslint-plugin-react-refresh`, `globals`
- Keep: all `@radix-ui/*`, `lucide-react`, `tailwind-merge`, `clsx`, `class-variance-authority`, `tailwindcss-animate`, `next-themes`, `sonner`, `zod`, `date-fns`, `cmdk`, `vaul`, `embla-carousel-react`, `input-otp`, `react-resizable-panels`, `recharts`, `react-day-picker`

```json
{
  "name": "floripa-bound",
  "private": true,
  "version": "0.1.0",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  }
}
```

**Step 5: Install dependencies**

```bash
rm -rf node_modules package-lock.json
npm install next@latest react@18 react-dom@18
npm install @radix-ui/react-accordion @radix-ui/react-alert-dialog @radix-ui/react-aspect-ratio @radix-ui/react-avatar @radix-ui/react-checkbox @radix-ui/react-collapsible @radix-ui/react-context-menu @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-hover-card @radix-ui/react-label @radix-ui/react-menubar @radix-ui/react-navigation-menu @radix-ui/react-popover @radix-ui/react-progress @radix-ui/react-radio-group @radix-ui/react-scroll-area @radix-ui/react-select @radix-ui/react-separator @radix-ui/react-slider @radix-ui/react-slot @radix-ui/react-switch @radix-ui/react-tabs @radix-ui/react-toast @radix-ui/react-toggle @radix-ui/react-toggle-group @radix-ui/react-tooltip
npm install class-variance-authority clsx cmdk date-fns embla-carousel-react input-otp lucide-react next-themes react-day-picker react-resizable-panels recharts sonner tailwind-merge tailwindcss-animate vaul zod
npm install -D typescript @types/node @types/react @types/react-dom tailwindcss postcss autoprefixer eslint eslint-config-next @tailwindcss/typography
```

**Step 6: Commit**

```bash
git add -A && git commit -m "chore: replace Vite config with Next.js config"
```

---

### Task 3: Move source files out of `src/` to project root

**Files:**
- Move: `src/components/` → `components/`
- Move: `src/hooks/` → `hooks/`
- Move: `src/lib/` → `lib/`
- Move: `src/assets/` → `public/`
- Move: `src/index.css` → `app/globals.css`

**Step 1: Move directories**

```bash
cd /Users/anakin/projects-arthur/floripa-bound
mv src/components ./components
mv src/hooks ./hooks
mv src/lib ./lib
cp src/assets/hero-beach.jpg public/hero-beach.jpg
mkdir -p app
mv src/index.css app/globals.css
rm -rf src
```

**Step 2: Commit**

```bash
git add -A && git commit -m "refactor: move source files to Next.js structure"
```

---

### Task 4: Create `app/globals.css`

**Files:**
- Modify: `app/globals.css`

**Step 1: Update the CSS file**

Remove the Google Fonts `@import` line (fonts will be loaded via `next/font/google`). Keep everything else the same.

Remove this line from the top of `app/globals.css`:
```css
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&family=Playfair+Display:wght@600;700;800&display=swap');
```

**Step 2: Commit**

```bash
git add -A && git commit -m "style: remove Google Fonts import from CSS"
```

---

### Task 5: Create `app/layout.tsx`

**Files:**
- Create: `app/layout.tsx`

**Step 1: Create the root layout**

```tsx
import type { Metadata } from "next";
import { Playfair_Display, DM_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Viagem Floripa 2026",
  description: "Viagem Floripa 2026",
  authors: [{ name: "Arthur Nunes" }],
  openGraph: {
    title: "Viagem Floripa 2026",
    description: "Viagem Floripa 2026",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${playfairDisplay.variable} ${dmSans.variable}`}>
      <body className="bg-background text-foreground font-body">
        <TooltipProvider>
          <Toaster />
          <Sonner />
          {children}
        </TooltipProvider>
      </body>
    </html>
  );
}
```

**Step 2: Commit**

```bash
git add -A && git commit -m "feat: create Next.js root layout with fonts and metadata"
```

---

### Task 6: Create `app/page.tsx`

**Files:**
- Create: `app/page.tsx`

**Step 1: Create the home page**

```tsx
import HeroSection from "@/components/HeroSection";
import ScheduleSection from "@/components/ScheduleSection";
import ChecklistSection from "@/components/ChecklistSection";
import CostSection from "@/components/CostSection";

export default function Home() {
  return (
    <main>
      <HeroSection />
      <ScheduleSection />
      <ChecklistSection />
      <CostSection />
      <footer className="py-8 text-center text-sm text-muted-foreground font-body bg-background border-t border-border">
        Feito com ☀️ para a galera · Floripa 2026
      </footer>
    </main>
  );
}
```

**Step 2: Commit**

```bash
git add -A && git commit -m "feat: create home page"
```

---

### Task 7: Create `app/not-found.tsx`

**Files:**
- Create: `app/not-found.tsx`

**Step 1: Create the 404 page**

```tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted">
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold">404</h1>
        <p className="mb-4 text-xl text-muted-foreground">Oops! Page not found</p>
        <Link href="/" className="text-primary underline hover:text-primary/90">
          Return to Home
        </Link>
      </div>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add -A && git commit -m "feat: create 404 page"
```

---

### Task 8: Update components for Next.js compatibility

**Files:**
- Modify: `components/HeroSection.tsx` — add `"use client"`, replace img with `next/image`
- Modify: `components/ChecklistSection.tsx` — add `"use client"`
- Modify: `components/NavLink.tsx` — replace react-router-dom with next/link
- Modify: `components/ui/toaster.tsx` — add `"use client"` if not present
- Modify: `components/ui/sonner.tsx` — add `"use client"` if not present
- Modify: `components/ui/tooltip.tsx` — add `"use client"` if not present
- Modify: `hooks/use-mobile.tsx` — add `"use client"`
- Modify: `hooks/use-toast.ts` — add `"use client"`

**Step 1: Update `HeroSection.tsx`**

Add `"use client";` as the first line.

Replace the hero image import and `<img>` tag:
- Remove: `import heroImage from "@/assets/hero-beach.jpg";`
- Add: `import Image from "next/image";`
- Replace: `<img src={heroImage} alt="Florianópolis coastline" className="w-full h-full object-cover" />`
- With: `<Image src="/hero-beach.jpg" alt="Florianópolis coastline" fill className="object-cover" priority />`

**Step 2: Update `ChecklistSection.tsx`**

Add `"use client";` as the first line.

**Step 3: Update `NavLink.tsx`**

Replace entire file with a Next.js version using `next/link`:

```tsx
import Link from "next/link";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface NavLinkProps {
  href: string;
  className?: string;
  activeClassName?: string;
  children?: React.ReactNode;
}

const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(
  ({ className, href, ...props }, ref) => {
    return (
      <Link ref={ref} href={href} className={cn(className)} {...props} />
    );
  },
);

NavLink.displayName = "NavLink";

export { NavLink };
```

**Step 4: Add `"use client"` to hooks and interactive UI components**

Add `"use client";` as the first line to:
- `hooks/use-mobile.tsx`
- `hooks/use-toast.ts`

Check `components/ui/sonner.tsx`, `components/ui/toaster.tsx`, `components/ui/tooltip.tsx` — add `"use client";` if they use hooks or browser APIs and don't already have it.

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: update components for Next.js compatibility"
```

---

### Task 9: Update `tailwind.config.ts` content paths

**Files:**
- Modify: `tailwind.config.ts`

**Step 1: Update content paths**

Change the `content` array to:

```ts
content: [
  "./app/**/*.{ts,tsx}",
  "./components/**/*.{ts,tsx}",
  "./lib/**/*.{ts,tsx}",
  "./hooks/**/*.{ts,tsx}",
],
```

(Remove `./pages/**/*` and `./src/**/*` paths.)

**Step 2: Commit**

```bash
git add -A && git commit -m "chore: update Tailwind content paths for Next.js"
```

---

### Task 10: Update `components.json` for Next.js

**Files:**
- Modify: `components.json`

**Step 1: Update shadcn/ui config**

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "app/globals.css",
    "baseColor": "slate",
    "cssVariables": true,
    "prefix": ""
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  }
}
```

Key changes: `rsc: true`, CSS path changed to `app/globals.css`.

**Step 2: Commit**

```bash
git add -A && git commit -m "chore: update shadcn/ui config for Next.js"
```

---

### Task 11: Build and verify

**Step 1: Run the build**

```bash
cd /Users/anakin/projects-arthur/floripa-bound && npm run build
```

Expected: Build succeeds with no errors.

**Step 2: Fix any build errors**

If there are TypeScript or import errors, fix them. Common issues:
- Missing `"use client"` on components using hooks
- Image imports that need updating
- react-router-dom references in UI components (search with `grep -r "react-router-dom"`)

**Step 3: Run dev server and verify visually**

```bash
npm run dev
```

Visit `http://localhost:3000` and verify all sections render correctly.

**Step 4: Commit any fixes**

```bash
git add -A && git commit -m "fix: resolve build errors from migration"
```

---

### Task 12: Clean up and update CLAUDE.md

**Files:**
- Modify: `CLAUDE.md`
- Delete: `eslint.config.js` (Next.js uses its own ESLint config via `eslint-config-next`)

**Step 1: Remove old ESLint config**

```bash
rm -f eslint.config.js
```

**Step 2: Update `CLAUDE.md`**

Update to reflect Next.js project structure, new commands (`npm run dev` on port 3000, `npm run build`, `npm run start`, `npm run lint`), and App Router architecture.

**Step 3: Clean up `/tmp/floripa-next`**

```bash
rm -rf /tmp/floripa-next
```

**Step 4: Commit**

```bash
git add -A && git commit -m "chore: clean up old config and update CLAUDE.md"
```

---

### Task 13: Add `.gitignore` entries for Next.js

**Files:**
- Modify: `.gitignore`

**Step 1: Ensure Next.js entries are in `.gitignore`**

Add if missing:
```
.next/
out/
```

**Step 2: Commit**

```bash
git add -A && git commit -m "chore: add Next.js entries to .gitignore"
```
