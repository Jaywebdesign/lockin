"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CircleDashed,
  Plus,
  Rocket,
  Target,
} from "lucide-react";

import { GoalStatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { calculateGoalProgress } from "@/lib/calculations/progress";
import { formatDateLabel, relativeDaysText } from "@/lib/dates/calendar";
import { cn } from "@/lib/utils";
import type { GoalStatus, GoalWithMilestones } from "@/types/domain";

const FILTERS: { value: "all" | GoalStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
];

export function GoalsBoard({
  goals,
  today,
}: {
  goals: GoalWithMilestones[];
  today: string;
}) {
  const [filter, setFilter] = useState<"all" | GoalStatus>("all");

  const counts = {
    all: goals.length,
    active: goals.filter((goal) => goal.status === "active").length,
    paused: goals.filter((goal) => goal.status === "paused").length,
    completed: goals.filter((goal) => goal.status === "completed").length,
    archived: goals.filter((goal) => goal.status === "archived").length,
  };

  const visible =
    filter === "all" ? goals : goals.filter((goal) => goal.status === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Set the direction"
        title="Goals"
        description="Big outcomes broken into milestones — so you can see real progress, not just wishes."
        actions={
          <Button asChild className="h-10 rounded-full px-5">
            <Link href="/goals/new">
              <Plus className="size-4" />
              New goal
            </Link>
          </Button>
        }
      />

      {goals.length === 0 ? (
        <EmptyState
          title="No goals yet"
          description="Start with one outcome that matters to you. Give it a target date, then break it into a few milestones — LockIn will show your progress from there."
          actionHref="/goals/new"
          actionLabel="Create your first goal"
          actionIcon={Rocket}
          secondaryHref="/tasks?new=1"
          secondaryLabel="Or add a task first"
        />
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Filter goals by status"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FILTERS.map((item) => {
              const active = filter === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(item.value)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active
                      ? "bg-primary text-primary-foreground shadow-[0_10px_22px_-12px_color-mix(in_oklab,var(--primary)_80%,transparent)]"
                      : "bg-card/70 text-muted-foreground ring-1 ring-border/70 hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[11px] leading-5 tabular-nums",
                      active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {counts[item.value]}
                  </span>
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border/80 bg-card/50 px-6 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                No {filter === "all" ? "" : `${filter} `}goals right now.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-full px-4"
                onClick={() => setFilter("all")}
              >
                Show all goals
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((goal) => {
                const progress = calculateGoalProgress(goal, goal.milestones);
                const isDone = goal.status === "completed";
                return (
                  <Link
                    key={goal.id}
                    href={`/goals/${goal.id}`}
                    className="group ambient-panel soft-shadow flex flex-col rounded-3xl p-5 ring-1 ring-border/70 transition-all hover:-translate-y-0.5 hover:ring-primary/35"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-2xl",
                          isDone
                            ? "bg-[color-mix(in_oklab,var(--chart-3)_20%,transparent)] text-[color:color-mix(in_oklab,var(--chart-3)_60%,var(--foreground))]"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        {isDone ? (
                          <Target className="size-[18px]" />
                        ) : progress.state === "no-milestones" ? (
                          <CircleDashed className="size-[18px]" />
                        ) : (
                          <Target className="size-[18px]" />
                        )}
                      </span>
                      <GoalStatusBadge status={goal.status} />
                    </div>

                    <h2 className="mt-4 line-clamp-2 text-base leading-snug font-semibold tracking-tight text-foreground group-hover:text-primary">
                      {goal.title}
                    </h2>
                    {goal.description ? (
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {goal.description}
                      </p>
                    ) : null}

                    <div className="mt-5 flex-1">
                      {progress.state === "no-milestones" ? (
                        <div className="rounded-2xl bg-muted/50 px-3.5 py-3 ring-1 ring-border/50">
                          <p className="text-xs font-medium text-foreground">
                            Incomplete plan
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                            No milestones yet — open the goal to break it down.
                          </p>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-end justify-between gap-2">
                            <span className="text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
                              {progress.percent}%
                            </span>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {progress.completed} of {progress.total} milestones
                            </span>
                          </div>
                          <Progress
                            value={progress.percent ?? 0}
                            className="mt-2.5 h-2 bg-secondary"
                            aria-label={`${goal.title} progress`}
                          />
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-border/60 pt-3.5 text-xs text-muted-foreground">
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <CalendarDays className="size-3.5 shrink-0" />
                        <span className="truncate">
                          {formatDateLabel(goal.target_date, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                          {" · "}
                          {relativeDaysText(goal.target_date, today)}
                        </span>
                      </span>
                      <ArrowRight className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
