import type { Goal, Milestone, Task } from "@/types/domain";

import { addDays, getDateInTimezone } from "@/lib/dates/calendar";

export type GoalProgress =
  | {
      state: "no-milestones";
      percent: number | null;
      completed: number;
      total: 0;
    }
  | {
      state: "ready";
      percent: number;
      completed: number;
      total: number;
    };

/**
 * Goal progress (TPRD 6.2):
 * - Completed goals show 100%.
 * - Goals without milestones are in an "incomplete plan" state — never 0%.
 * - Otherwise: (completed milestones / total milestones) * 100.
 * Target dates passing never auto-complete a goal.
 */
export function calculateGoalProgress(
  goal: Pick<Goal, "status">,
  milestones: Pick<Milestone, "status">[],
): GoalProgress {
  const total = milestones.length;
  const completed = milestones.filter((milestone) => milestone.status === "completed").length;

  if (total === 0) {
    return {
      state: "no-milestones",
      percent: goal.status === "completed" ? 100 : null,
      completed: 0,
      total: 0,
    };
  }

  if (goal.status === "completed") {
    return { state: "ready", percent: 100, completed, total };
  }

  return {
    state: "ready",
    percent: Math.round((completed / total) * 100),
    completed,
    total,
  };
}

export type DailyTaskProgress = {
  state: "no-tasks" | "ready";
  percent: number | null;
  completed: number;
  total: number;
};

/**
 * Daily task completion (TPRD 6.4):
 * (completed tasks due today / total tasks due today) * 100.
 * Undated tasks are excluded. No tasks due today => explicit "no tasks" state.
 */
export function calculateDailyTaskProgress(
  tasks: Pick<Task, "due_date" | "status">[],
  today: string,
): DailyTaskProgress {
  const dueToday = tasks.filter((task) => task.due_date === today);
  if (dueToday.length === 0) {
    return { state: "no-tasks", percent: null, completed: 0, total: 0 };
  }

  const completed = dueToday.filter((task) => task.status === "completed").length;
  return {
    state: "ready",
    percent: Math.round((completed / dueToday.length) * 100),
    completed,
    total: dueToday.length,
  };
}

/** A task is overdue when its due date is before today and it is still pending. */
export function isTaskOverdue(
  task: Pick<Task, "due_date" | "status">,
  today: string,
): boolean {
  return task.status === "pending" && Boolean(task.due_date) && task.due_date! < today;
}

/** Tasks due before today that are still pending, oldest first. */
export function getOverdueTasks<T extends Pick<Task, "due_date" | "status">>(
  tasks: T[],
  today: string,
): T[] {
  return tasks
    .filter((task) => isTaskOverdue(task, today))
    .sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));
}

/** Pending tasks due after today but within the given window, soonest first. */
export function getUpcomingTasks<T extends Pick<Task, "due_date" | "status">>(
  tasks: T[],
  today: string,
  days = 7,
): T[] {
  const end = addDays(today, days);
  return tasks
    .filter(
      (task) =>
        task.status === "pending" &&
        task.due_date !== null &&
        task.due_date > today &&
        task.due_date <= end,
    )
    .sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));
}

const PRIORITY_WEIGHT: Record<Task["priority"], number> = { high: 0, medium: 1, low: 2 };

/**
 * Ordering for task lists: pending first, overdue before dated/undated
 * pending, higher priority first, then by due date and time.
 */
export function sortTasksForList<T extends Pick<Task, "status" | "due_date" | "due_time" | "priority">>(
  tasks: T[],
  today: string,
): T[] {
  return [...tasks].sort((a, b) => {
    if (a.status !== b.status) return a.status === "pending" ? -1 : 1;

    if (a.status === "pending") {
      const aOverdue = Boolean(a.due_date && a.due_date < today);
      const bOverdue = Boolean(b.due_date && b.due_date < today);
      if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;
      if (a.due_date !== b.due_date) {
        if (a.due_date === null) return 1;
        if (b.due_date === null) return -1;
        return a.due_date.localeCompare(b.due_date);
      }
      if (PRIORITY_WEIGHT[a.priority] !== PRIORITY_WEIGHT[b.priority]) {
        return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      }
    }

    if (a.due_time !== b.due_time) {
      if (a.due_time === null) return 1;
      if (b.due_time === null) return -1;
      return a.due_time.localeCompare(b.due_time);
    }

    return 0;
  });
}

export type TaskStats = {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  dueToday: number;
  dueTodayCompleted: number;
  dueTodayPercent: number | null;
  upcoming: number;
};

export function calculateTaskStats(
  tasks: Pick<Task, "due_date" | "status">[],
  today: string,
): TaskStats {
  const daily = calculateDailyTaskProgress(tasks, today);
  return {
    total: tasks.length,
    completed: tasks.filter((task) => task.status === "completed").length,
    pending: tasks.filter((task) => task.status === "pending").length,
    overdue: getOverdueTasks(tasks, today).length,
    dueToday: daily.total,
    dueTodayCompleted: daily.completed,
    dueTodayPercent: daily.percent,
    upcoming: getUpcomingTasks(tasks, today).length,
  };
}

export type DailyActivity = {
  date: string;
  /** Tasks completed on this local calendar day, by completion timestamp. */
  completed: number;
  /** Tasks due on this day. */
  due: number;
  /** Tasks due on this day that are completed. */
  dueCompleted: number;
  /** Completion rate among tasks due this day, or null when none are due. */
  rate: number | null;
};

/** Builds per-day task activity for charts, using completed_at in local time. */
export function buildTaskActivity(
  tasks: Pick<Task, "due_date" | "status" | "completed_at">[],
  dates: string[],
  timeZone: string,
): DailyActivity[] {
  const completedByDate = new Map<string, number>();
  for (const task of tasks) {
    if (task.status !== "completed" || !task.completed_at) continue;
    const localDate = getDateInTimezone(task.completed_at, timeZone);
    completedByDate.set(localDate, (completedByDate.get(localDate) ?? 0) + 1);
  }

  const dueByDate = new Map<string, { due: number; completed: number }>();
  for (const task of tasks) {
    if (!task.due_date) continue;
    const entry = dueByDate.get(task.due_date) ?? { due: 0, completed: 0 };
    entry.due += 1;
    if (task.status === "completed") entry.completed += 1;
    dueByDate.set(task.due_date, entry);
  }

  return dates.map((date) => {
    const dueEntry = dueByDate.get(date) ?? { due: 0, completed: 0 };
    return {
      date,
      completed: completedByDate.get(date) ?? 0,
      due: dueEntry.due,
      dueCompleted: dueEntry.completed,
      rate: dueEntry.due > 0 ? Math.round((dueEntry.completed / dueEntry.due) * 100) : null,
    };
  });
}

/** Whether two date-only ranges overlap (inclusive). */
export function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}
