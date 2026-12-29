import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Flame,
  ListTodo,
  NotebookPen,
  Repeat,
  Sparkles,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { InstallAppButton } from "@/components/pwa/install-app-button";
import { Mascot } from "@/components/shared/mascot";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { getAuthContext } from "@/lib/data/auth";

export const metadata: Metadata = {
  title: "LockIn — Set goals. Build routines. Stay accountable.",
  description:
    "LockIn connects your goals to milestones, daily tasks, and repeatable habits so you always know what to do next.",
};

const FEATURES: {
  icon: LucideIcon;
  title: string;
  description: string;
  accent: string;
}[] = [
  {
    icon: Target,
    title: "Goals with a plan",
    description:
      "Break big outcomes into milestones and track progress that actually means something.",
    accent: "bg-primary/10 text-primary",
  },
  {
    icon: ListTodo,
    title: "Daily tasks",
    description:
      "See what's due today, what's overdue, and what's next — linked to the goal it moves forward.",
    accent:
      "bg-[color-mix(in_oklab,var(--chart-5)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-5)_75%,var(--foreground))]",
  },
  {
    icon: Repeat,
    title: "Habits & streaks",
    description:
      "Build routines on the days that suit you, check in with one tap, and watch consistency grow.",
    accent:
      "bg-[color-mix(in_oklab,var(--chart-2)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-2)_75%,var(--foreground))]",
  },
  {
    icon: NotebookPen,
    title: "Weekly reviews",
    description:
      "Take five quiet minutes to reflect on what worked, what didn't, and what to change.",
    accent:
      "bg-[color-mix(in_oklab,var(--chart-4)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-4)_75%,var(--foreground))]",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Set the goal",
    description: "Name what you're working toward and when you want to reach it.",
  },
  {
    step: "02",
    title: "Map the milestones",
    description: "Turn the finish line into a handful of clear checkpoints.",
  },
  {
    step: "03",
    title: "Do the next small thing",
    description: "Add tasks and habits, then let your daily view show you what matters today.",
  },
];

const PREVIEW_TASKS = [
  { title: "Outline the portfolio case study", tag: "High", done: true, time: "9:00 AM" },
  { title: "Draft milestone: first mockup", tag: "Medium", done: false, time: "1:30 PM" },
  { title: "Evening walk — 20 minutes", tag: "Habit", done: false, time: "6:00 PM" },
];

export default async function LandingPage() {
  const auth = await getAuthContext();
  const appHref = auth
    ? auth.profile?.onboarding_completed_at
      ? "/dashboard"
      : "/onboarding"
    : null;

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      {/* Decorative ambient light */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[34rem] w-[64rem] max-w-none -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--primary)_22%,transparent),transparent)] blur-2xl"
      />

      {/* Top navigation */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
          <a href="#how-it-works" className="transition-colors hover:text-foreground">
            How it works
          </a>
          <a href="#features" className="transition-colors hover:text-foreground">
            Features
          </a>
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <InstallAppButton />
          <ThemeToggle />
          {appHref ? (
            <Button asChild className="h-10 rounded-full px-5">
              <Link href={appHref}>
                Open LockIn
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="hidden h-10 rounded-full px-4 sm:inline-flex">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild className="h-10 rounded-full px-5">
                <Link href="/signup">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-10 pb-16 sm:px-8 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pt-20 lg:pb-24">
          <div className="space-y-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-primary ring-1 ring-primary/15">
              <Sparkles className="size-3.5" />
              Your goals. Your progress.
            </span>
            <div className="space-y-5">
              <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-foreground sm:text-5xl lg:text-6xl">
                A better day starts with a{" "}
                <span className="bg-gradient-to-r from-primary via-[color-mix(in_oklab,var(--primary)_70%,var(--chart-4))] to-[color-mix(in_oklab,var(--primary)_75%,var(--chart-2))] bg-clip-text text-transparent">
                  plan.
                </span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
                LockIn connects the goals you care about to milestones, today&apos;s tasks, and
                the small habits that add up — so you always know what to do next.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {appHref ? (
                <Button asChild className="h-12 w-full rounded-full px-7 text-[15px] sm:w-auto">
                  <Link href={appHref}>
                    Open your dashboard
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild className="h-12 w-full rounded-full px-7 text-[15px] sm:w-auto">
                    <Link href="/signup">
                      Start free
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-12 w-full rounded-full bg-card/60 px-7 text-[15px] sm:w-auto"
                  >
                    <Link href="/login">I already have an account</Link>
                  </Button>
                </>
              )}
            </div>

            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              {["Private by default", "No ads, no noise", "Works on every screen"].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Product preview */}
          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <div
              aria-hidden
              className="absolute -inset-6 -z-10 rounded-[3rem] bg-gradient-to-br from-primary/20 via-transparent to-[color-mix(in_oklab,var(--chart-2)_16%,transparent)] blur-2xl"
            />
            <div className="ambient-panel soft-shadow rounded-[2rem] p-5 ring-1 ring-border/70 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Today&apos;s priorities
                  </p>
                  <p className="mt-1 text-lg font-semibold tracking-tight text-foreground">
                    Plan. Execute. Reflect.
                  </p>
                </div>
                <span className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <CalendarDays className="size-[18px]" />
                </span>
              </div>

              <div className="mt-5 rounded-2xl bg-card/80 p-4 ring-1 ring-border/60">
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span>Daily progress</span>
                  <span className="text-foreground">1 of 3 done</span>
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-primary to-[color-mix(in_oklab,var(--primary)_60%,var(--chart-4))]" />
                </div>
              </div>

              <ul className="mt-4 space-y-2.5">
                {PREVIEW_TASKS.map((task) => (
                  <li
                    key={task.title}
                    className="flex items-center gap-3 rounded-2xl bg-card/70 px-3.5 py-3 ring-1 ring-border/50"
                  >
                    <span
                      className={
                        task.done
                          ? "flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
                          : "size-5 shrink-0 rounded-full border-2 border-muted-foreground/30"
                      }
                    >
                      {task.done ? <Check className="size-3" strokeWidth={3} /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={
                          task.done
                            ? "block truncate text-sm text-muted-foreground line-through"
                            : "block truncate text-sm font-medium text-foreground"
                        }
                      >
                        {task.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {task.time}
                      </span>
                    </span>
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
                      {task.tag}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-primary/10 via-card to-[color-mix(in_oklab,var(--chart-2)_10%,var(--card))] px-4 py-3 ring-1 ring-border/60">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--chart-2)_16%,transparent)] text-[color:var(--chart-2)]">
                    <Flame className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">3 day streak</p>
                    <p className="text-xs text-muted-foreground">Small steps, every day.</p>
                  </div>
                </div>
                <div className="hidden items-center gap-1.5 sm:flex">
                  {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
                    <span
                      key={`${day}-${index}`}
                      className={
                        index < 4
                          ? "flex size-7 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground"
                          : "flex size-7 items-center justify-center rounded-full bg-muted text-[11px] font-medium text-muted-foreground"
                      }
                    >
                      {day}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="absolute -right-3 -bottom-6 hidden items-center gap-2.5 rounded-2xl bg-card/95 px-4 py-3 ring-1 ring-border/70 soft-shadow backdrop-blur sm:flex lg:-right-6">
              <Mascot size="sm" />
              <div className="max-w-[11rem]">
                <p className="text-xs font-semibold text-foreground">One day at a time.</p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  One goal at a time.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
              How it works
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              From big goal to today&apos;s next step
            </h2>
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              Ambition is easy. Follow-through is a system. LockIn keeps the whole chain in one
              calm place.
            </p>
          </div>

          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {STEPS.map((item, index) => (
              <div
                key={item.step}
                className="relative rounded-3xl bg-card/70 p-6 ring-1 ring-border/70"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-[0.18em] text-primary">
                    {item.step}
                  </span>
                  {index < STEPS.length - 1 ? (
                    <ArrowRight className="hidden size-4 text-muted-foreground/50 md:block" />
                  ) : null}
                </div>
                <h3 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8 lg:pb-24">
          <div className="rounded-[2.25rem] bg-gradient-to-br from-primary/[0.07] via-card/60 to-[color-mix(in_oklab,var(--chart-4)_8%,var(--card))] p-6 ring-1 ring-border/70 sm:p-10">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-xl space-y-3">
                <p className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
                  Everything in one place
                </p>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Built for steady progress, not hacks
                </h2>
              </div>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Create your free account
                <ArrowRight className="size-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-3xl bg-card/80 p-6 ring-1 ring-border/60 transition-shadow hover:soft-shadow"
                  >
                    <span
                      className={`flex size-11 items-center justify-center rounded-2xl ${feature.accent}`}
                    >
                      <Icon className="size-5" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-foreground">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-3xl bg-card/80 px-6 py-6 ring-1 ring-border/60 sm:flex-row">
              <div className="flex items-center gap-3.5">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <TrendingUp className="size-5" />
                </span>
                <div>
                  <p className="text-base font-semibold tracking-tight text-foreground">
                    See your trends over time
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Daily completion, goal progress, and habit consistency — at a glance.
                  </p>
                </div>
              </div>
              {appHref ? (
                <Button asChild className="h-11 w-full rounded-full px-6 sm:w-auto">
                  <Link href={appHref}>Open LockIn</Link>
                </Button>
              ) : (
                <Button asChild className="h-11 w-full rounded-full px-6 sm:w-auto">
                  <Link href="/signup">
                    Get started
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-5 py-7 text-sm text-muted-foreground sm:flex-row sm:px-8">
          <Logo />
          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            One day at a time. One goal at a time. Your data stays private to your account.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="underline-offset-4 hover:text-foreground hover:underline">
              Log in
            </Link>
            <Link href="/signup" className="underline-offset-4 hover:text-foreground hover:underline">
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
