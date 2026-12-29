"use client";

import { useMemo, useState } from "react";
import {
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronRight,
  Flame,
  Quote,
  Repeat,
  Sparkles,
} from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { ReviewForm } from "./review-form";

export type WeekOption = {
  weekStart: string;
  weekEnd: string;
  rangeEnd: string;
  label: string;
  rangeLabel: string;
  isCurrent: boolean;
  hasReview: boolean;
};

export type WeekSummary = {
  completedTasks: number;
  checkIns: number;
  rate: number | null;
  datedTotal: number;
  totalDays: number;
};

export type ReviewItem = {
  id: string;
  week_start: string;
  accomplishments: string;
  challenges: string;
  improvements: string;
  updated_at: string;
};

const CARD =
  "rounded-3xl border-0 ring-1 ring-border/70 ambient-panel soft-shadow [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]";

function weekLabelFor(weekStart: string, weeks: WeekOption[]): string {
  return weeks.find((week) => week.weekStart === weekStart)?.label ?? weekStart;
}

function formatSavedDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function ReviewsBoard({
  weeks,
  summaries,
  reviews,
  currentWeekStart,
}: {
  weeks: WeekOption[];
  summaries: Record<string, WeekSummary>;
  reviews: ReviewItem[];
  currentWeekStart: string;
  today: string;
}) {
  const [selected, setSelected] = useState(currentWeekStart);

  const week = useMemo(
    () => weeks.find((item) => item.weekStart === selected) ?? weeks[0],
    [weeks, selected],
  );
  const summary = summaries[week.weekStart];
  const review = reviews.find((item) => item.week_start === week.weekStart) ?? null;

  const savedReviews = useMemo(
    () => [...reviews].sort((a, b) => (a.week_start < b.week_start ? 1 : -1)),
    [reviews],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reflect, then adjust"
        title="Weekly reviews"
        description="A quiet few minutes at the end of the week to notice what worked, what didn't, and what to try next. One page, three honest prompts."
      />

      {/* Week picker */}
      <div className="space-y-2.5">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Choose a week
        </p>
        <div
          role="tablist"
          aria-label="Select a week to review"
          className="flex snap-x gap-2 overflow-x-auto pb-1.5 [scrollbar-width:thin]"
        >
          {weeks.map((item) => {
            const active = item.weekStart === week.weekStart;
            return (
              <button
                key={item.weekStart}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelected(item.weekStart)}
                className={cn(
                  "flex shrink-0 snap-start flex-col gap-0.5 rounded-2xl px-4 py-2.5 text-left transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active
                    ? "bg-primary text-primary-foreground shadow-[0_12px_26px_-14px_color-mix(in_oklab,var(--primary)_85%,transparent)]"
                    : "bg-card/70 text-foreground ring-1 ring-border/70 hover:bg-muted/60",
                )}
              >
                <span className="flex items-center gap-1.5 text-sm font-medium whitespace-nowrap">
                  {item.isCurrent ? "This week" : item.label}
                  {item.hasReview ? (
                    <CheckCircle2
                      className={cn(
                        "size-3.5 shrink-0",
                        active ? "text-primary-foreground" : "text-primary",
                      )}
                    />
                  ) : null}
                </span>
                <span
                  className={cn(
                    "text-[11px] whitespace-nowrap",
                    active ? "text-primary-foreground/75" : "text-muted-foreground",
                  )}
                >
                  {item.isCurrent ? item.label : "Tap to reflect"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Week summary */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3.5 rounded-2xl bg-card/70 p-4 ring-1 ring-border/70">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Check className="size-[18px]" strokeWidth={2.5} />
          </span>
          <div className="min-w-0">
            <p className="text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
              {summary.completedTasks}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {summary.completedTasks === 1 ? "Task completed" : "Tasks completed"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3.5 rounded-2xl bg-card/70 p-4 ring-1 ring-border/70">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--chart-3)_18%,transparent)] text-[color:color-mix(in_oklab,var(--chart-3)_60%,var(--foreground))]">
            <Flame className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
              {summary.rate === null ? "—" : `${summary.rate}%`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {summary.datedTotal === 0
                ? "No dated tasks that week"
                : `Completion across ${summary.datedTotal} dated ${summary.datedTotal === 1 ? "task" : "tasks"}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3.5 rounded-2xl bg-card/70 p-4 ring-1 ring-border/70">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--chart-5)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-5)_75%,var(--foreground))]">
            <Repeat className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
              {summary.checkIns}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Habit {summary.checkIns === 1 ? "check-in" : "check-ins"} over{" "}
              {summary.totalDays} {summary.totalDays === 1 ? "day" : "days"}
            </p>
          </div>
        </div>
      </div>

      {/* Reflection form */}
      <Card className={CARD}>
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
              {week.isCurrent ? "This week" : "Week in review"}
            </p>
            <CardTitle className="text-lg font-semibold tracking-tight sm:text-xl">
              {week.rangeLabel}
            </CardTitle>
            <CardDescription className="flex items-center gap-1.5">
              <CalendarRange className="size-3.5" />
              {week.isCurrent
                ? "Reflect on the week so far — you can come back and add to it later."
                : "Looking back at a past week. Add anything you learned after the fact."}
            </CardDescription>
          </div>
          {review ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
              <CheckCircle2 className="size-3.5" />
              Saved {formatSavedDate(review.updated_at)}
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-muted/70 px-3 py-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5" />
              Not saved yet
            </span>
          )}
        </CardHeader>
        <CardContent>
          <ReviewForm
            key={week.weekStart}
            weekStart={week.weekStart}
            weekLabel={week.rangeLabel}
            hasReview={Boolean(review)}
            updatedAt={review?.updated_at ?? null}
            defaultValues={{
              accomplishments: review?.accomplishments ?? "",
              challenges: review?.challenges ?? "",
              improvements: review?.improvements ?? "",
            }}
          />
        </CardContent>
      </Card>

      {/* Saved reviews */}
      <section className="space-y-4" aria-labelledby="saved-reviews-heading">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2
              id="saved-reviews-heading"
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              Past reflections
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {savedReviews.length === 0
                ? "Once you save a review it will collect here — a record of how you grew."
                : `${savedReviews.length} saved ${savedReviews.length === 1 ? "review" : "reviews"}. Re-read them when you need perspective.`}
            </p>
          </div>
        </div>

        {savedReviews.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-border/80 bg-card/50 px-6 py-9 text-center">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Quote className="size-[18px]" />
            </span>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Nothing saved yet. Start with this week — three prompts, a few honest lines,
              and you&apos;re done.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {savedReviews.map((item) => {
              const isCurrent = item.week_start === currentWeekStart;
              return (
                <li
                  key={item.id}
                  className="rounded-3xl bg-card/75 p-5 ring-1 ring-border/70 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold tracking-tight text-foreground">
                        {isCurrent ? "This week" : weekLabelFor(item.week_start, weeks)}
                      </h3>
                      {isCurrent ? (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                          In progress
                        </span>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelected(item.week_start);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="h-8 rounded-full px-3 text-xs text-muted-foreground"
                    >
                      {isCurrent ? "Open this week" : "Revisit & edit"}
                      <ChevronRight className="size-3.5" />
                    </Button>
                  </div>

                  <dl className="mt-4 grid gap-4 sm:grid-cols-3">
                    {(
                      [
                        ["What went well", item.accomplishments],
                        ["What felt hard", item.challenges],
                        ["What to try next", item.improvements],
                      ] as const
                    ).map(([label, text]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                          {label}
                        </dt>
                        <dd
                          className={cn(
                            "mt-1.5 text-sm leading-relaxed whitespace-pre-line",
                            text ? "text-foreground/90" : "text-muted-foreground/70 italic",
                          )}
                        >
                          {text || "Skipped this week."}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
