# LockIn

LockIn connects longer-term goals to milestones, daily tasks, and repeatable habits so you always know what to do next. It is a calm, ambient-soft-minimal workspace: goals with dates and progress, milestones, tasks with priorities and overdue indicators, habit check-ins with streaks, a progress view, weekly reviews, and a notification bell with in-app reminders.

Built with **Next.js 16 (App Router, Turbopack)**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui**, **Supabase** (Postgres + Auth + Row Level Security), and **Recharts**.

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in the two NEXT_PUBLIC_* values + server keys
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Auth note:** by default the hosted Supabase project requires email confirmation on
> sign-up, so create your test account through the Supabase dashboard (or confirm the
> email) before logging in. Password reset sends a Supabase email link back to
> `/auth/callback` then `/reset-password`.

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Supabase project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | Supabase publishable/anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | server/scripts only | Optional admin jobs; never import in client code |
| `SUPABASE_ACCESS_TOKEN` | scripts only | Supabase CLI: `db:push`, `db:types` |
| `SUPABASE_DB_PASSWORD` | scripts only | Database password for CLI/migration/RLS scripts |
| `APP_URL` | server | Public site URL used in auth email redirects (`http://localhost:3000` locally) |
| `NEXT_PUBLIC_MASCOT_URL` | browser | Optional mascot artwork URL; defaults to `/mascot/sidekick.png` |
| `RESEND_API_KEY` | reserved | Not used yet — email reminders are not connected (see below) |

Never commit `.env.local`. Only `.env.example` belongs in the repo.

### Supabase project setup

1. Create a Supabase project and put its URL, anon key, DB password, and a personal
   access token in `.env.local` (see `.env.example`).
2. Apply the migrations in `supabase/migrations/` to the hosted project:

   ```bash
   npm run db:push
   ```

   The script syncs `supabase/` to a temp work directory, links the project, and runs
   `supabase db push --remote`. On Windows this avoids Controlled Folder Access blocking
   the CLI from writing inside `Documents`.
3. Regenerate TypeScript DB types after schema changes:

   ```bash
   npm run db:types   # rewrites src/types/database.ts via the Supabase CLI
   ```
4. In Supabase **Authentication → URL Configuration**, set the Site URL to your app URL
   and add `http://localhost:3000/auth/callback` and
   `https://<your-domain>/auth/callback` to the redirect URLs.
5. Keep Row Level Security enabled. Migrations create owner-only policies plus triggers
   that keep derived ownership columns and progress consistent.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` / `npm run start` | Production build and serve |
| `npm run lint` | ESLint (Next.js 16 + React Compiler rules) |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm test` | Vitest unit tests for progress/habit/date calculations (32 tests) |
| `npm run test:db` | pgTAP RLS/constraint suite against the hosted DB (39 assertions, every test rolls back) |
| `npm run db:push` | Push `supabase/migrations` to the hosted project |
| `npm run db:types` | Regenerate `src/types/database.ts` |
| `npm run smoke` | End-to-end route smoke check against a running server on `:3000` (creates an isolated user, seeds data, asserts pages + empty states + notifications, then removes the user) |
| `npm run demo:seed` / `demo:remove` | Create or remove a populated demo account (`demo@lockin.test` / `LockIn-Demo-2026!`) for exploring the UI |
| `npm run mascot:build` | Re-render the mascot artwork and every app/PWA icon: `public/mascot/sidekick.svg` → `sidekick.png`, `src/app/icon.png`, `favicon.ico`, `src/app/apple-icon.png`, `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` |

The DB scripts use the helpers in `scripts/`:

- `scripts/db.mjs` — connects through the Supabase pooler (tries direct IPv6, then poolers).
- `scripts/db-query.mjs` — ad-hoc SQL, e.g. `node scripts/db-query.mjs "select count(*) from public.goals"` or `node scripts/db-query.mjs @path/to/file.sql`.
- `scripts/run-rls-tests.mjs` — runs `supabase/tests/rls_and_constraints_test.sql` over a plain Postgres connection, so no Docker is required.
- `scripts/supabase-cli.mjs` — runs the local Supabase CLI with `.env.local` loaded and the required project flags.
- `scripts/sync-supabase-workdir.mjs` — mirrors `supabase/` to the temp work directory (`out`) and copies generated config back (`in`).

## Routes

| Route | Access | Notes |
| --- | --- | --- |
| `/` | public | Landing page |
| `/login`, `/signup`, `/forgot-password` | public (redirects signed-in users to `/dashboard`) | Supabase Auth email/password |
| `/auth/callback` | public | Exchanges email link codes for a session |
| `/reset-password` | signed-in (recovery) | Set a new password |
| `/onboarding` | authenticated, un-onboarded | 3-step wizard (name, timezone, focus areas, planning + review rhythm) |
| `/dashboard` | authenticated + onboarded | Greeting, 4 stat cards, today's priorities, overdue/upcoming, goals progress, today's habits, reminders, starter steps for new accounts |
| `/goals`, `/goals/new`, `/goals/[id]` | authenticated | Goal library with status tabs, create form with duration presets + milestone drafts, goal detail with inline edit, milestones, linked tasks |
| `/tasks` | authenticated | All / Today / Upcoming / Overdue / Completed tabs; quick links `/tasks?new=1[&goal=<id>]` open the create dialog |
| `/habits` | authenticated | Stats, weekday schedule circles, streaks, 7-day history, pause/resume, check-ins; `/habits?new=1` opens the create dialog |
| `/progress` | authenticated | Range tabs (7/14/30 days) area chart, stat cards, goal progress, habit consistency, 10-week consistency grid |
| `/reviews` | authenticated | Weekly review upsert per `(user, week_start)`, week picker, summary tiles, past reflections |
| `/settings` | authenticated | Profile name/timezone/focus areas/rhythms, email, password change, sign out |
| `/api/notifications` | authenticated | JSON notification feed; also syncs derived reminder notifications |

Every authenticated page has loading, empty, and error handling (route-level
`loading.tsx` / `error.tsx` / `not-found.tsx` plus per-screen empty states).

## Architecture

```
src/
  app/
    (auth)/            login, signup, forgot-password, reset-password + loading/error
    (app)/             authenticated shell + loading/error/not-found
      dashboard/ goals/ tasks/ habits/ progress/ reviews/ settings/
    onboarding/        authenticated onboarding wizard
    auth/callback/     Supabase code-exchange route
    api/notifications/ in-app notification feed route handler
  actions/             server actions (Zod validated, auth-checked, revalidate app routes)
  components/
    ui/                shadcn/ui primitives (radix-nova, pill buttons, rounded cards)
    layout/            AppShell, nav, ThemeToggle, NotificationsBell, QuickAdd, UserMenu, Logo
    shared/            PageHeader, EmptyState, StatCard, ConfirmDialog, FormMessage, TimezoneSelect, Mascot
    features/          optimistic toggle buttons for tasks/habits/milestones
    pwa/               service-worker registration, install button/card, install guide, offline banner
  lib/
    data/              server-only loaders (auth context, queries, notification sync)
    calculations/      pure progress, task-activity/overdue, habit streak/history logic (+ tests)
    dates/             timezone-aware date helpers (+ tests)
    validations/       Zod schemas and form converters
    supabase/          config, browser client, server client
    pwa/               client install-prompt state (beforeinstallprompt + appinstalled)
  proxy.ts             Next.js 16 proxy: refreshes session, guards app/auth routes
  app/manifest.ts      PWA manifest (served at /manifest.webmanifest)
public/
  sw.js                service worker: precache shell, static-asset cache, offline fallback
  offline.html         standalone offline page (styled, light/dark, works without JS)
  icons/               192/512/maskable app icons rendered from the mascot
supabase/
  migrations/          schema, RLS policies, ownership hardening triggers
  tests/               pgTAP RLS/constraint assertions
```

Key patterns:

- **Server-first data**: authenticated pages are async server components calling
  `requireAppContext()` and loaders in `src/lib/data/queries.ts` through the RLS-scoped
  Supabase server client. No client-side data layer.
- **Server actions** live in `src/actions/`, validate with Zod, return `ActionState`
  (field errors or a message), and revalidate app routes via `revalidateApp()`. Goal
  creation/update and onboarding redirect; deletes push client-side.
- **Forms** use React Hook Form + `zodResolver` with shared components; dialog form bodies
  mount only while open so background `router.refresh()` never wipes user input.
- **Optimistic toggles** (`TaskCheckButton`, `HabitCheckButton`, `MilestoneToggleButton`)
  use the derived-state-during-render pattern instead of `useEffect` sync.
- **Dates & timezones**: date-only fields (`YYYY-MM-DD`) and wall-clock times are stored
  as such; "today" is computed in the profile timezone (`getTodayInTimezone`), and
  timestamps (reminders, completed_at) are stored in UTC.
- **Theme**: light (Direction B — soft lavender, purple primary) is the default; dark
  (Direction A — dark plum/indigo, lavender primary) is available via the theme toggle
  and respects `system`. Vivid accents are reserved for charts/celebrations. See
  `docs/DESIGN.md`.
- **Mascot**: `Mascot` / `MascotNote` render `/mascot/sidekick.png` (or
  `NEXT_PUBLIC_MASCOT_URL`). The sidekick — a soft violet flame-drop companion whose style
  follows the reference art in `design/Mascot/` — is kept as editable vector source in
  `public/mascot/sidekick.svg`; `npm run mascot:build` re-renders `sidekick.png` and the
  app icons (`src/app/icon.png`, `src/app/favicon.ico`) with `sharp`. If the image ever fails
  to load, the component falls back to a gentle gradient blob.

## Installable app (PWA)

LockIn is installable as a Progressive Web App from any modern browser — desktop Chrome/Edge, Android Chrome/Edge/Samsung Internet, and iOS/iPadOS Safari (Share → Add to Home Screen). In production over HTTPS it opens in a standalone, full-screen window with its own icon, splash colors, and app shortcuts (Today, Tasks, Goals).

- **Manifest**: `src/app/manifest.ts` → `/manifest.webmanifest` (name, `start_url: "/dashboard"`, standalone, theme/background colors, light/dark metadata).
- **Icons**: generated by `npm run mascot:build` from `public/mascot/sidekick.svg` with `sharp` — `public/icons/icon-192.png`, `icon-512.png`, maskable `icon-maskable-512.png`, plus `src/app/apple-icon.png` (180px) and the existing favicon/icon.
- **Service worker** (`public/sw.js`, served with `Cache-Control: no-store` via `next.config.ts`): precaches the offline page, manifest, mascot, and icons on install; cache-first for immutable `/_next/static/`, `/icons/`, `/mascot/`, and the manifest; network-only for navigations with the cached `/offline.html` fallback when the network fails; everything else (auth callbacks, API routes, server actions) always hits the network. HTML is never cached because app pages contain private, signed-in data.
- **Registration** (`PwaManager` in the root layout) runs in production only, so dev/HMR is never shadowed by the cache. Bump `CACHE_VERSION` in `public/sw.js` when precached assets or the strategy change.
- **Install UI**: `InstallAppButton` appears in the landing header and app header when the browser fires `beforeinstallprompt` (or on iOS, where it opens a Share-sheet guide). Settings has an `Install LockIn` card with the same native prompt or platform instructions; both hide once installed. A small `OfflineBanner` appears while `navigator.onLine` is false.
- **Safe areas**: `viewportFit: "cover"` + env(safe-area-inset-*) padding on the app header/bottom nav and offline page keep standalone mode clear of notches and home indicators.

The service worker requires a secure context (HTTPS or localhost) and only registers in `next build` + `next start` / Vercel deployments. To verify locally: `npm run build && npm run start`, open the app, check DevTools → Application → Service Workers & Manifest, then go offline and navigate — the offline page should appear.

## Reminders and notifications — current limits

- Notifications are **in-app only**. The bell polls `/api/notifications` on mount,
  navigation, and open; `syncReminderNotifications()` derives overdue-task, due-soon,
  and habit reminders into the `notifications` table for the current user.
- **Email reminders are not wired up.** `RESEND_API_KEY` and `daily_planning_time` /
  `weekly_review_time` profile fields are stored for a future scheduled job, but no
  cron/queue sends email today. Reminder times are still surfaced in the UI.
- Weekly reviews are fully usable in-app (one review per week, editable; clearing all
  fields cleans the text) but there is no separate delete-review button yet.

## Testing

```bash
npm run lint
npm run typecheck
npm test
npm run test:db     # hosted DB, all transactions roll back
npm run build
npm run start -- --port 3000   # in one terminal
npm run smoke                  # in another terminal
```

`npm run smoke` is a self-cleaning end-to-end check: it inserts a confirmed test user
directly in `auth.users`, signs in through Supabase Auth using the same cookies as the
app, verifies redirects and rendered content on public, onboarding, empty-state, and
seeded pages, checks `/api/notifications`, and deletes the test user at the end.

## Deploying to Vercel

1. Push the repo to GitHub and import it in Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `APP_URL`
   (your production URL), and optionally `NEXT_PUBLIC_MASCOT_URL`.
3. Set `APP_URL` and the Supabase Auth Site URL / redirect URLs to the production
   domain (`https://<domain>/auth/callback`).
4. Apply migrations (`npm run db:push` from a machine with `.env.local`) before or
   during the first deploy.
