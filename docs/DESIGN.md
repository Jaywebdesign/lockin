# LockIn — Design Notes (from user reference images)

Source folder: `design/` (`Color Reffernce/`, `Light Mode/`, `Dark mode/`).
These are working notes captured during the build; revisit alongside the references.

## Overarching direction: ambient soft minimalism

- Calm, uncluttered screens: one primary focus per view, lots of breathing room, minimal chrome.
- Soft ambient light: diffuse gradient glows / tinted washes behind cards (lavender, blush, warm
  cream in light mode; plum/lilac glow with occasional amber spark in dark mode). No hard edges.
- Low-contrast surfaces and hairline borders; depth comes from soft shadows and subtle tonal steps.
- Restrained accent: purple is the only brand accent used for primary actions/progress; the vivid
  chart/heat accents (lime, orange, magenta, blue) stay confined to data and celebratory moments.
- Gentle rounded geometry (large radii, pill buttons), calm motion (short fades/eases, no bouncy noise).
- Typography: quiet, confident; oversized numerals only for key stats; muted secondary copy.
- The mascot is a soft ambient companion — small, friendly appearances, never loud or blocking.

## Brand direction (from `design/Color Reffernce/Screenshot 2026-12-26 151410.png`)

Two complementary themes; the same wordmark, cards, and progress bar appear in both.

**Direction A — Dark, focused and premium**
- Deep plum/indigo surfaces (app background ~`#241C3A`, card ~`#332850`, elevated ~`#3D3160`).
- Near-white text; soft lavender muted text.
- Purple/lavender accent for progress and highlights.
- Copy tone: "Stay consistent.", "One day at a time. One goal at a time.",
  "Focused. Intentional. Accountable."

**Direction B — Light, minimal and approachable**
- White / soft lavender surfaces (`#FFFFFF` cards on `#F5F2FC`-style background).
- Near-black text, gray secondary text.
- **Purple/violet primary** (progress fill ~`#7C5CFF` on a lavender track).
- Copy tone: "LockIn. A better day starts with a plan.",
  "Today's priorities — Plan. Execute. Reflect.", "LockIn. Your goals. Your progress."

## Supporting accents (data viz, states, streaks — from the other references)

| Accent | Approx. | Suggested use |
|---|---|---|
| Electric lime/yellow | `#E6F000` / `#F2E900` | Dark-mode charts, highlight pills, active nav |
| Vibrant orange | `#F97316` | Streak/flame, primary CTA highlights |
| Lime olive | `#8FA31E` | Habit progress bars |
| Magenta/pink | `#D96BC6` | Habit progress bars, category accents |
| Warm brown | `#5A2A1E` | Category accents |
| Electric blue | `#2F6BF6` | Selected timeline item, charts |
| Mint/teal | `#2ED3B7` | Positive trend lines ("+12.5%") |
| Charcoal | `#161616` | Pill buttons / dark cards in light mode |

## UI motifs to reuse

- Mobile-first, single-column on phones; airy spacing; **large rounded cards** (~24–32 px radius),
  soft shadows, subtle borders, occasional tinted/gradient backdrops.
- **Pill buttons** (full-width CTAs on mobile, black/orange/purple depending on theme).
- **Bottom navigation** with a raised circular **"+" FAB** in the centre.
- **Weekday circles** `M T W T F S S` with the active day filled (used in habit creation and streaks).
- **Streak / reward cards**: flame or medal icon, big number ("3 Day Streak!", "10 days streak").
- **Progress visuals**: rounded vertical bars with % inside; smooth area/line charts with gradient fill;
  contribution-style heatmap grid; thin rounded horizontal progress bars.
- **Stat cards**: big numerals, small muted labels, delta chips, segmented tabs (7d / 14d / 30d).
- **Habit form pattern**: name field, optional goal (date / amount), repeat-day circles, reminder toggle,
  full-width pill submit ("Save Habit").
- **Dashboard pattern**: greeting + date header, avatar/icon buttons, "Today's priorities" card with progress,
  one highlighted item (blue "next up" card), list rows with time and subtitle.

## Mascot (pending — user is still designing it)

- A mascot sidekick for users. Not received yet.
- Plan: reserve a single `Mascot` component + `/public/mascot/` folder for placement in
  onboarding, empty states, and streak celebrations. Use a neutral placeholder until assets arrive.

## Open design questions

- Confirm: Direction B as the default light theme + Direction A as dark theme, purple primary in both?
- Typography: Geist (currently installed) vs a rounder display face for headings/numerals.
- Final logo/wordmark asset (currently text "LockIn.").
