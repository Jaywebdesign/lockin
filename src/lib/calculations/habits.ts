import type { Habit, HabitLog } from "@/types/domain";

import { addDays, isoWeekday } from "@/lib/dates/calendar";

export const WEEKDAY_LABELS: Record<number, string> = {
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
  7: "Sun",
};

/** Short weekday labels ordered Monday (1) through Sunday (7). */
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 7] as const;

/** ISO weekdays only, unique, sorted ascending. */
export function normalizeTargetDays(days: readonly number[] | null | undefined): number[] {
  if (!days?.length) return [];
  return [...new Set(days.filter((day) => Number.isInteger(day) && day >= 1 && day <= 7))].sort(
    (a, b) => a - b,
  );
}

type HabitSchedule = Pick<Habit, "frequency" | "target_days" | "start_date">;

/**
 * Whether a habit is scheduled on a local calendar date.
 * Daily habits are scheduled every day from their start date.
 * Weekly habits are scheduled only on their selected ISO weekdays.
 */
export function isHabitScheduledOn(habit: HabitSchedule, date: string): boolean {
  if (date < habit.start_date) return false;
  if (habit.frequency === "daily") return true;
  return normalizeTargetDays(habit.target_days).includes(isoWeekday(date));
}

/** Scheduled dates for a habit between two local dates (inclusive). */
export function getScheduledDates(habit: HabitSchedule, from: string, to: string): string[] {
  if (from > to) return [];

  if (habit.frequency === "daily") {
    const start = habit.start_date > from ? habit.start_date : from;
    if (start > to) return [];
    const dates: string[] = [];
    let cursor = start;
    let guard = 0;
    while (cursor <= to && guard < 10_000) {
      dates.push(cursor);
      cursor = addDays(cursor, 1);
      guard += 1;
    }
    return dates;
  }

  const targets = new Set(normalizeTargetDays(habit.target_days));
  if (targets.size === 0) return [];

  const start = habit.start_date > from ? habit.start_date : from;
  if (start > to) return [];

  const dates: string[] = [];
  let cursor = start;
  let guard = 0;
  while (cursor <= to && guard < 10_000) {
    if (targets.has(isoWeekday(cursor))) dates.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return dates;
}

export type HabitStats = {
  /** Scheduled dates from start date through today. */
  expected: number;
  /** Completed scheduled check-ins (unscheduled logs are ignored). */
  completed: number;
  /** Consistency percent, or null when nothing has been scheduled yet. */
  consistency: number | null;
  /** Consecutive completed scheduled occurrences ending at the latest opportunity. */
  currentStreak: number;
  /** Longest run of consecutive completed scheduled occurrences. */
  longestStreak: number;
  /** Whether today is a scheduled day. */
  scheduledToday: boolean;
  /** Whether today's scheduled check-in is recorded. */
  completedToday: boolean;
};

/**
 * Habit statistics (TPRD 6.6 + 6.7).
 *
 * - Consistency counts only scheduled dates from start date through today.
 *   Unscheduled days never count for or against the user.
 * - Streaks count consecutive completed *scheduled occurrences*: a weekly
 *   habit's streak survives between its scheduled days.
 * - Today's not-yet-completed occurrence does not break a streak; it simply
 *   hasn't extended it yet.
 */
export function calculateHabitStats(
  habit: HabitSchedule & Pick<Habit, "id">,
  logs: Pick<HabitLog, "habit_id" | "completion_date">[],
  today: string,
): HabitStats {
  const completedDates = new Set(
    logs.filter((log) => log.habit_id === habit.id).map((log) => log.completion_date),
  );

  const scheduled = getScheduledDates(habit, habit.start_date, today);
  const expected = scheduled.length;
  const completed = scheduled.filter((date) => completedDates.has(date)).length;
  const scheduledToday = scheduled.includes(today);
  const completedToday = completedDates.has(today);

  // Longest streak: walk every scheduled occurrence. An unfinished today is
  // pending, not missed, so it is skipped when penalising a broken run.
  let longestStreak = 0;
  let running = 0;
  for (const date of scheduled) {
    if (date === today && !completedDates.has(today)) continue;
    if (completedDates.has(date)) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  // Current streak: walk backwards. The latest occurrence counts only if done;
  // if it's still today's pending occurrence, start from the previous one.
  let currentStreak = 0;
  let index = scheduled.length - 1;
  if (index >= 0 && scheduled[index] === today && !completedDates.has(today)) {
    index -= 1;
  }
  while (index >= 0 && completedDates.has(scheduled[index])) {
    currentStreak += 1;
    index -= 1;
  }

  return {
    expected,
    completed,
    consistency: expected > 0 ? Math.round((completed / expected) * 100) : null,
    currentStreak,
    longestStreak,
    scheduledToday,
    completedToday,
  };
}

/** "Every day" or "Mon, Wed, Fri". */
export function describeHabitSchedule(habit: Pick<Habit, "frequency" | "target_days">): string {
  if (habit.frequency === "daily") return "Every day";
  const days = normalizeTargetDays(habit.target_days);
  if (days.length === 0) return "No days selected";
  if (days.length === 7) return "Every day";
  return days.map((day) => WEEKDAY_LABELS[day]).join(", ");
}

export type HabitHistoryCell = {
  date: string;
  scheduled: boolean;
  completed: boolean;
  missed: boolean;
};

/**
 * Recent scheduled-day cells for compact history strips (most recent last).
 * Unscheduled days are marked `scheduled: false` so they render as rest days.
 */
export function buildHabitHistory(
  habit: HabitSchedule & Pick<Habit, "id">,
  logs: Pick<HabitLog, "habit_id" | "completion_date">[],
  today: string,
  length = 7,
): HabitHistoryCell[] {
  const completed = new Set(
    logs.filter((log) => log.habit_id === habit.id).map((log) => log.completion_date),
  );
  const cells: HabitHistoryCell[] = [];
  for (let offset = length - 1; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset);
    const scheduled = isHabitScheduledOn(habit, date);
    const isCompleted = completed.has(date);
    cells.push({
      date,
      scheduled,
      completed: scheduled && isCompleted,
      missed: scheduled && !isCompleted && date < today,
    });
  }
  return cells;
}
