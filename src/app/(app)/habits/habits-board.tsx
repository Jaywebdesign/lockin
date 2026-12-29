"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Circle,
  Ellipsis,
  Flame,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { deleteHabitAction, setHabitActiveAction } from "@/actions/habits";
import { HabitCheckButton } from "@/components/features/habits/habit-check-button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import {
  WEEKDAY_LABELS,
  WEEKDAY_ORDER,
  buildHabitHistory,
  calculateHabitStats,
  describeHabitSchedule,
  normalizeTargetDays,
} from "@/lib/calculations/habits";
import { formatTime12h, isoWeekday } from "@/lib/dates/calendar";
import { cn } from "@/lib/utils";
import type { Habit, HabitLog } from "@/types/domain";

import { HabitFormDialog } from "./habit-form-dialog";

const CARD =
  "rounded-3xl border-0 ring-1 ring-border/70 ambient-panel soft-shadow [--card-spacing:--spacing(5)]";

export function HabitsBoard({
  habits,
  logs,
  today,
  openNew,
}: {
  habits: Habit[];
  logs: HabitLog[];
  today: string;
  openNew: boolean;
}) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [urlDialogDismissed, setUrlDialogDismissed] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Habit | null>(null);
  const [activePendingId, setActivePendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Quick links like /habits?new=1 open the create dialog without an effect:
  // the URL flag drives visibility until the dialog closes. Closing tidies the
  // URL so a refresh doesn't reopen it, and the dismissed flag resets once
  // the URL is clean.
  if (!openNew && urlDialogDismissed) setUrlDialogDismissed(false);
  const formOpen = (openNew && !urlDialogDismissed) || dialogOpen;

  function handleFormOpenChange(next: boolean) {
    if (!next && openNew) {
      setUrlDialogDismissed(true);
      router.replace("/habits", { scroll: false });
    }
    setDialogOpen(next);
    if (!next) setEditingHabit(null);
  }

  const rows = habits.map((habit) => ({
    habit,
    stats: calculateHabitStats(habit, logs, today),
    history: buildHabitHistory(habit, logs, today, 7),
  }));

  const activeRows = rows.filter((row) => row.habit.is_active);
  const scheduledToday = activeRows.filter((row) => row.stats.scheduledToday);
  const checkedInToday = scheduledToday.filter((row) => row.stats.completedToday).length;
  const bestStreak = activeRows.reduce(
    (best, row) => Math.max(best, row.stats.currentStreak),
    0,
  );

  function openCreate() {
    setEditingHabit(null);
    setDialogOpen(true);
  }

  function openEdit(habit: Habit) {
    setEditingHabit(habit);
    setDialogOpen(true);
  }

  function toggleActive(habit: Habit) {
    if (activePendingId) return;
    setActivePendingId(habit.id);
    startTransition(async () => {
      const result = await setHabitActiveAction({
        id: habit.id,
        isActive: !habit.is_active,
      });
      setActivePendingId(null);
      if (result.status === "error") {
        toast.error(result.message ?? "Couldn't update that habit.");
        return;
      }
      if (result.message) toast.success(result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Small steps, every day"
        title="Habits"
        description="Routines that carry you toward your goals without relying on motivation. Check in once a day — rest days never break your streak."
        actions={
          <Button type="button" onClick={openCreate} className="h-10 rounded-full px-5">
            <Plus className="size-4" />
            New habit
          </Button>
        }
      />

      {habits.length === 0 ? (
        <EmptyState
          title="No habits yet"
          description="Pick one small routine you can repeat this week — a glass of water, ten pages, a five-minute stretch. Check in each day and watch your streak grow."
          actionHref="/habits?new=1"
          actionLabel="Create your first habit"
          actionIcon={Repeat}
          secondaryHref="/goals"
          secondaryLabel="See your goals"
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Active habits"
              value={activeRows.length}
              hint={
                habits.length - activeRows.length > 0
                  ? `${habits.length - activeRows.length} paused — history kept`
                  : "All systems gentle"
              }
              icon={Repeat}
              accent="pink"
            />
            <StatCard
              label="Checked in today"
              value={`${checkedInToday} / ${scheduledToday.length}`}
              hint={
                scheduledToday.length === 0
                  ? "No habits scheduled today"
                  : checkedInToday === scheduledToday.length
                    ? "All done for today"
                    : "A small check-in keeps the streak alive"
              }
              icon={Check}
              accent="lime"
            />
            <StatCard
              label="Best current streak"
              value={bestStreak > 0 ? `${bestStreak}d` : "—"}
              hint={
                bestStreak > 0 ? "Keep the chain going" : "Today is a great day to start"
              }
              icon={Flame}
              accent="flame"
            />
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-2">
            {rows.map(({ habit, stats, history }) => {
              const active = habit.is_active;
              const targetDays =
                habit.frequency === "daily" ? WEEKDAY_ORDER : normalizeTargetDays(habit.target_days);
              const todayWeekday = isoWeekday(today);
              const toggling = activePendingId === habit.id;

              return (
                <Card key={habit.id} className={CARD}>
                  <CardContent className="space-y-4">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2
                            className={cn(
                              "text-base leading-snug font-semibold tracking-tight text-foreground",
                              !active && "text-muted-foreground",
                            )}
                          >
                            {habit.title}
                          </h2>
                          <Badge
                            variant="secondary"
                            className={cn(
                              "h-5 rounded-full px-2 text-[11px] font-medium",
                              active
                                ? "bg-primary/10 text-primary"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            {active ? "Active" : "Paused"}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {describeHabitSchedule(habit)}
                          {habit.reminder_time
                            ? ` · Reminder ${formatTime12h(habit.reminder_time)}`
                            : ""}
                        </p>
                        {habit.description ? (
                          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                            {habit.description}
                          </p>
                        ) : null}
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${habit.title}`}
                            className="shrink-0 rounded-full text-muted-foreground"
                          >
                            <Ellipsis className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 rounded-2xl p-1.5">
                          <DropdownMenuItem
                            className="rounded-xl px-2 py-2"
                            onSelect={() => openEdit(habit)}
                          >
                            <Pencil className="size-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={toggling}
                            className="rounded-xl px-2 py-2"
                            onSelect={() => toggleActive(habit)}
                          >
                            {active ? <Pause className="size-4" /> : <Play className="size-4" />}
                            {active ? "Pause habit" : "Resume habit"}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            className="rounded-xl px-2 py-2"
                            onSelect={() => setDeleteTarget(habit)}
                          >
                            <Trash2 className="size-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Weekday circles */}
                    <div className="flex items-center justify-between gap-1.5" aria-label="Scheduled weekdays">
                      {WEEKDAY_ORDER.map((day) => {
                        const scheduled =
                          habit.frequency === "daily" || targetDays.includes(day);
                        const isToday = day === todayWeekday;
                        const doneToday = isToday && stats.completedToday && scheduled;
                        return (
                          <span
                            key={day}
                            title={WEEKDAY_LABELS[day]}
                            className={cn(
                              "flex size-8 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
                              scheduled
                                ? doneToday
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-primary/12 text-primary"
                                : "bg-muted/60 text-muted-foreground/45",
                              isToday && scheduled && !doneToday && "ring-2 ring-primary/40 ring-offset-2 ring-offset-card",
                            )}
                          >
                            {WEEKDAY_LABELS[day].slice(0, 1)}
                          </span>
                        );
                      })}
                    </div>

                    {/* Streak + consistency */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-card/70 p-3.5 ring-1 ring-border/60">
                        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                          <Flame className="size-3.5 text-[color:var(--chart-2)]" />
                          Current streak
                        </p>
                        <p className="mt-1.5 flex items-baseline gap-1 text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
                          {stats.currentStreak}
                          <span className="text-xs font-normal text-muted-foreground">
                            {stats.currentStreak === 1 ? "day" : "days"}
                          </span>
                        </p>
                        <p className="mt-1.5 text-[11px] text-muted-foreground">
                          Longest: {stats.longestStreak}{" "}
                          {stats.longestStreak === 1 ? "day" : "days"}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-card/70 p-3.5 ring-1 ring-border/60">
                        <p className="text-xs font-medium text-muted-foreground">Consistency</p>
                        <p className="mt-1.5 text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
                          {stats.consistency === null ? "—" : `${stats.consistency}%`}
                        </p>
                        <Progress
                          value={stats.consistency ?? 0}
                          className="mt-2.5 h-1.5 bg-secondary"
                          aria-label={`${habit.title} consistency`}
                        />
                        <p className="mt-1.5 text-[11px] text-muted-foreground">
                          {stats.completed} of {stats.expected} scheduled days
                        </p>
                      </div>
                    </div>

                    {/* 7-day history strip */}
                    <div>
                      <p className="mb-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                        Last 7 days
                      </p>
                      <div className="grid grid-cols-7 gap-1.5">
                        {history.map((cell) => {
                          const isToday = cell.date === today;
                          const stateLabel = cell.completed
                            ? "Completed"
                            : !cell.scheduled
                              ? "Rest day"
                              : isToday
                                ? "Not checked in yet"
                                : "Missed";
                          return (
                            <div key={cell.date} className="flex flex-col items-center gap-1">
                              <span
                                title={`${cell.date} · ${stateLabel}`}
                                className={cn(
                                  "flex aspect-square w-full items-center justify-center rounded-xl border text-[10px]",
                                  cell.completed
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : cell.scheduled
                                      ? isToday
                                        ? "border-primary/40 bg-primary/5 text-primary"
                                        : "border-border bg-muted/50 text-muted-foreground"
                                      : "border-dashed border-border/70 bg-transparent text-muted-foreground/40",
                                )}
                              >
                                {cell.completed ? (
                                  <Check className="size-3.5" strokeWidth={3} />
                                ) : cell.scheduled ? (
                                  isToday ? (
                                    <Circle className="size-2.5" />
                                  ) : (
                                    <X className="size-3" />
                                  )
                                ) : (
                                  <span aria-hidden>·</span>
                                )}
                              </span>
                              <span className="text-[10px] text-muted-foreground">
                                {WEEKDAY_LABELS[isoWeekday(cell.date)].slice(0, 1)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Check-in */}
                    {!active ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={toggling}
                        onClick={() => toggleActive(habit)}
                        className="h-10 w-full rounded-full bg-card/60 px-5"
                      >
                        <Play className="size-4" />
                        {toggling ? "Resuming…" : "Resume habit"}
                      </Button>
                    ) : stats.scheduledToday ? (
                      <HabitCheckButton
                        habitId={habit.id}
                        checked={stats.completedToday}
                        title={habit.title}
                        variant="full"
                      />
                    ) : (
                      <div className="rounded-full bg-muted/60 px-4 py-2.5 text-center text-xs text-muted-foreground">
                        Rest day — not scheduled today
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      <HabitFormDialog
        open={formOpen}
        onOpenChange={handleFormOpenChange}
        habit={editingHabit}
        today={today}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete this habit?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” and all of its check-in history will be removed permanently. If you just need a break, pause it instead.`
            : ""
        }
        confirmLabel="Delete habit"
        pendingLabel="Deleting…"
        onConfirm={async () => {
          if (!deleteTarget) return;
          return deleteHabitAction({ id: deleteTarget.id });
        }}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
