"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Flame,
  Plus,
  Repeat,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { GoalStatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { Mascot } from "@/components/shared/mascot";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { formatDateLabel } from "@/lib/dates/calendar";
import { cn } from "@/lib/utils";
import type { GoalStatus } from "@/types/domain";

const CARD =
  "rounded-3xl border-0 ring-1 ring-border/70 ambient-panel soft-shadow [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]";

const RANGES = [7, 14, 30] as const;

type ActivityPoint = {
  date: string;
  label: string;
  completed: number;
  due: number;
  dueCompleted: number;
  rate: number | null;
};

type HabitRow = {
  id: string;
  title: string;
  consistency: number | null;
  completed: number;
  expected: number;
  currentStreak: number;
  longestStreak: number;
};

type HeatCell = {
  date: string;
  scheduled: number;
  completed: number;
  future: boolean;
};

type GoalRow = {
  id: string;
  title: string;
  status: GoalStatus;
  state: "no-milestones" | "ready";
  percent: number | null;
  completed: number;
  total: number;
};

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: ActivityPoint }>;
}) {
  const point = active ? payload?.[0]?.payload : undefined;
  if (!point) return null;
  return (
    <div className="rounded-2xl bg-card px-3.5 py-2.5 text-xs ring-1 ring-border/70 soft-shadow">
      <p className="font-semibold text-foreground">{point.label}</p>
      <p className="mt-1 text-muted-foreground">
        <span className="font-medium text-foreground">{point.completed}</span>{" "}
        {point.completed === 1 ? "task" : "tasks"} completed
      </p>
      {point.rate !== null ? (
        <p className="text-muted-foreground">
          <span className="font-medium text-foreground">{point.rate}%</span> of tasks due that
          day done
        </p>
      ) : null}
    </div>
  );
}

const HEAT_LEVELS = [
  "bg-muted/70",
  "bg-primary/20",
  "bg-primary/40",
  "bg-primary/65",
  "bg-primary",
];

function heatClass(cell: HeatCell): string {
  if (cell.future) return "bg-transparent ring-1 ring-inset ring-border/40";
  if (cell.scheduled === 0) return "bg-muted/45";
  if (cell.completed === 0) return "bg-muted";
  const ratio = cell.completed / cell.scheduled;
  const level = ratio >= 1 ? 4 : ratio >= 0.66 ? 3 : ratio >= 0.34 ? 2 : 1;
  return HEAT_LEVELS[level];
}

export function ProgressView({
  today,
  isEmpty,
  activity,
  taskStats,
  completed30,
  avgRate,
  checkIns30,
  bestStreak,
  habitRows,
  heatmap,
  heatStart,
  heatEnd,
  goals,
}: {
  today: string;
  isEmpty: boolean;
  activity: ActivityPoint[];
  taskStats: { total: number; completed: number; pending: number; overdue: number };
  completed30: number;
  avgRate: number | null;
  checkIns30: number;
  bestStreak: number;
  habitRows: HabitRow[];
  heatmap: HeatCell[];
  heatStart: string;
  heatEnd: string;
  goals: GoalRow[];
}) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(14);
  const chartData = activity.slice(-range);

  // Chunk the Monday-aligned days into week columns.
  const weeks: HeatCell[][] = [];
  for (let index = 0; index < heatmap.length; index += 7) {
    weeks.push(heatmap.slice(index, index + 7));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Look how far you've come"
        title="Progress"
        description="A calm look at your last 30 days — tasks completed, goals moving forward, and habits holding steady."
      />

      {isEmpty ? (
        <EmptyState
          title="Your progress story starts here"
          description="Once you add a goal, tick off a task, or check in on a habit, this page fills up with trends and gentle proof of your consistency."
          actionHref="/goals/new"
          actionLabel="Create a goal"
          actionIcon={Target}
          secondaryHref="/tasks?new=1"
          secondaryLabel="Add a task"
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Tasks done · 30 days"
              value={completed30}
              hint={`${taskStats.pending} still open · ${taskStats.overdue} overdue`}
              icon={CheckCircle2}
              accent="primary"
            />
            <StatCard
              label="Avg. completion rate"
              value={avgRate === null ? "—" : `${avgRate}%`}
              hint={
                avgRate === null
                  ? "Dated tasks show up here"
                  : "Across days with tasks due"
              }
              icon={TrendingUp}
              accent="lime"
            />
            <StatCard
              label="Habit check-ins · 30 days"
              value={checkIns30}
              hint={
                habitRows.length === 0
                  ? "No active habits yet"
                  : `${habitRows.length} active ${habitRows.length === 1 ? "habit" : "habits"}`
              }
              icon={Repeat}
              accent="pink"
            />
            <StatCard
              label="Best current streak"
              value={bestStreak > 0 ? `${bestStreak}d` : "—"}
              hint={bestStreak > 0 ? "Don't break the chain" : "Check in to start one"}
              icon={Flame}
              accent="flame"
            />
          </div>

          {/* Trend chart + goals */}
          <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
            <Card className={CARD}>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg font-semibold tracking-tight">
                    Tasks completed
                  </CardTitle>
                  <CardDescription>
                    Tick-offs by day, based on when you finished them.
                  </CardDescription>
                </div>
                <div
                  role="tablist"
                  aria-label="Chart range"
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-muted/70 p-1"
                >
                  {RANGES.map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={range === value}
                      onClick={() => setRange(value)}
                      className={cn(
                        "h-8 rounded-full px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        range === value
                          ? "bg-card text-foreground shadow-sm ring-1 ring-border/70"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {value}d
                    </button>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="tasksFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.32} />
                          <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        vertical={false}
                        stroke="var(--border)"
                        strokeDasharray="4 6"
                      />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        minTickGap={22}
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      />
                      <YAxis
                        allowDecimals={false}
                        width={44}
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      />
                      <Tooltip
                        content={<ChartTooltip />}
                        cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="completed"
                        stroke="var(--primary)"
                        strokeWidth={2.5}
                        fill="url(#tasksFill)"
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    Showing the last {range} days ·{" "}
                    {chartData.reduce((sum, day) => sum + day.completed, 0)} completed
                  </span>
                  {taskStats.total === 0 ? (
                    <Link
                      href="/tasks?new=1"
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Add a task to start the trend
                    </Link>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            <Card className={CARD}>
              <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                <div className="space-y-1">
                  <CardTitle className="text-lg font-semibold tracking-tight">
                    Goal progress
                  </CardTitle>
                  <CardDescription>Active, paused, and recently completed goals.</CardDescription>
                </div>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="-mr-1 h-8 shrink-0 rounded-full px-3 text-xs text-muted-foreground"
                >
                  <Link href="/goals">All</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {goals.length === 0 ? (
                  <div className="flex flex-col items-center rounded-2xl bg-card/70 px-4 py-6 text-center ring-1 ring-border/60">
                    <Mascot size="sm" />
                    <p className="mt-3 text-sm text-muted-foreground">
                      No goals to show yet. Set one and its progress will appear here.
                    </p>
                    <Button asChild size="sm" className="mt-3 h-9 rounded-full px-4">
                      <Link href="/goals/new">
                        <Plus className="size-3.5" />
                        New goal
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {goals.map((goal) => (
                      <li key={goal.id}>
                        <Link
                          href={`/goals/${goal.id}`}
                          className="group block rounded-2xl bg-card/70 p-4 ring-1 ring-border/60 transition-all hover:ring-primary/35"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground group-hover:text-primary">
                              {goal.title}
                            </p>
                            <GoalStatusBadge status={goal.status} className="h-5 px-2 text-[10px]" />
                          </div>
                          {goal.state === "no-milestones" ? (
                            <p className="mt-2 text-xs text-muted-foreground">
                              Incomplete plan — add milestones to track it.
                            </p>
                          ) : (
                            <div className="mt-2.5 flex items-center gap-3">
                              <Progress
                                value={goal.percent ?? 0}
                                className="h-1.5 flex-1 bg-secondary"
                              />
                              <span className="w-16 shrink-0 text-right text-xs font-medium text-foreground tabular-nums">
                                {goal.percent}%
                              </span>
                            </div>
                          )}
                          {goal.state === "ready" && goal.total > 0 ? (
                            <p className="mt-1.5 text-[11px] text-muted-foreground">
                              {goal.completed} of {goal.total} milestones
                            </p>
                          ) : null}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Habit consistency + heatmap */}
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <Card className={CARD}>
              <CardHeader className="space-y-1">
                <CardTitle className="text-lg font-semibold tracking-tight">
                  Habit consistency
                </CardTitle>
                <CardDescription>
                  Completed scheduled days since each habit began.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {habitRows.length === 0 ? (
                  <div className="flex flex-col items-center rounded-2xl bg-card/70 px-4 py-6 text-center ring-1 ring-border/60">
                    <Mascot size="sm" />
                    <p className="mt-3 text-sm text-muted-foreground">
                      No active habits yet. One small routine is enough to start.
                    </p>
                    <Button asChild size="sm" className="mt-3 h-9 rounded-full px-4">
                      <Link href="/habits?new=1">
                        <Plus className="size-3.5" />
                        New habit
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-4">
                    {habitRows.map((habit) => (
                      <li key={habit.id}>
                        <div className="flex items-center justify-between gap-3">
                          <p className="min-w-0 truncate text-sm font-medium text-foreground">
                            {habit.title}
                          </p>
                          <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                            {habit.currentStreak > 0 ? (
                              <span className="inline-flex items-center gap-1 font-medium text-[color:color-mix(in_oklab,var(--chart-2)_75%,var(--foreground))]">
                                <Flame className="size-3" />
                                {habit.currentStreak}d
                              </span>
                            ) : null}
                            <span className="font-semibold text-foreground tabular-nums">
                              {habit.consistency === null ? "—" : `${habit.consistency}%`}
                            </span>
                          </span>
                        </div>
                        <Progress
                          value={habit.consistency ?? 0}
                          className="mt-2 h-1.5 bg-secondary"
                          aria-label={`${habit.title} consistency`}
                        />
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {habit.completed} of {habit.expected} scheduled days · longest streak{" "}
                          {habit.longestStreak} {habit.longestStreak === 1 ? "day" : "days"}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className={CARD}>
              <CardHeader className="space-y-1">
                <CardTitle className="text-lg font-semibold tracking-tight">
                  Consistency grid
                </CardTitle>
                <CardDescription>
                  The last 10 weeks — each square counts how many active habits you checked in
                  on that day.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2.5">
                  <div className="mt-[18px] grid shrink-0 grid-rows-7 gap-1 text-[10px] text-muted-foreground">
                    {["Mon", "", "Wed", "", "Fri", "", "Sun"].map((label, index) => (
                      <span key={index} className="flex h-4 items-center">
                        {label}
                      </span>
                    ))}
                  </div>
                  <div className="flex min-w-0 flex-1 items-start gap-1 overflow-x-auto pb-1">
                    {weeks.map((week, weekIndex) => (
                      <div key={week[0]?.date ?? weekIndex} className="grid shrink-0 grid-rows-7 gap-1">
                        {week.map((cell) => {
                          const dateLabel = formatDateLabel(cell.date, {
                            month: "short",
                            day: "numeric",
                          });
                          const label = cell.future
                            ? `${dateLabel} · upcoming`
                            : cell.scheduled === 0
                              ? `${dateLabel} · no habits scheduled`
                              : `${dateLabel} · ${cell.completed} of ${cell.scheduled} checked in`;
                          return (
                            <span
                              key={cell.date}
                              title={label}
                              aria-label={label}
                              className={cn(
                                "size-4 rounded-[5px] transition-colors",
                                heatClass(cell),
                                cell.date === today && "ring-2 ring-primary/50 ring-offset-1 ring-offset-card",
                              )}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-muted-foreground">
                  <span>
                    {formatDateLabel(heatStart, { month: "short", day: "numeric" })} –{" "}
                    {formatDateLabel(heatEnd, { month: "short", day: "numeric" })}
                  </span>
                  <span className="flex items-center gap-1.5">
                    Less
                    <span className="size-3 rounded-[4px] bg-muted/45" />
                    <span className="size-3 rounded-[4px] bg-muted" />
                    <span className="size-3 rounded-[4px] bg-primary/20" />
                    <span className="size-3 rounded-[4px] bg-primary/40" />
                    <span className="size-3 rounded-[4px] bg-primary/65" />
                    <span className="size-3 rounded-[4px] bg-primary" />
                    More
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
