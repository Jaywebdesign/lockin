import type { Metadata } from "next";
import { addDays, eachDate, startOfWeekMonday } from "@/lib/dates/calendar";

export const metadata: Metadata = {
  title: "Progress",
  description: "Trends for task completion, goal progress, and habit consistency.",
};

import {
  calculateGoalProgress,
  calculateTaskStats,
  buildTaskActivity,
} from "@/lib/calculations/progress";
import { calculateHabitStats, isHabitScheduledOn } from "@/lib/calculations/habits";
import { requireAppContext } from "@/lib/data/auth";
import { loadGoals, loadHabitsWithLogs, loadTasks } from "@/lib/data/queries";
import { formatDateLabel, getTodayInTimezone } from "@/lib/dates/calendar";
import { sortGoalsForDisplay } from "@/lib/sorting";

import { ProgressView } from "./progress-view";

export default async function ProgressPage() {
  const { profile } = await requireAppContext();
  const timeZone = profile.timezone || "Africa/Lagos";
  const today = getTodayInTimezone(timeZone);

  const [tasks, habitData, goals] = await Promise.all([
    loadTasks(),
    loadHabitsWithLogs(),
    loadGoals(),
  ]);

  const dates30 = eachDate(addDays(today, -29), today);
  const activity = buildTaskActivity(tasks, dates30, timeZone).map((day) => ({
    ...day,
    label: formatDateLabel(day.date, { month: "short", day: "numeric" }),
  }));

  const taskStats = calculateTaskStats(tasks, today);
  const completed30 = activity.reduce((sum, day) => sum + day.completed, 0);
  const rateDays = activity.filter((day) => day.rate !== null);
  const avgRate =
    rateDays.length > 0
      ? Math.round(rateDays.reduce((sum, day) => sum + (day.rate ?? 0), 0) / rateDays.length)
      : null;

  const activeHabits = habitData.habits.filter((habit) => habit.is_active);
  const habitRows = activeHabits.map((habit) => {
    const stats = calculateHabitStats(habit, habitData.logs, today);
    return {
      id: habit.id,
      title: habit.title,
      consistency: stats.consistency,
      completed: stats.completed,
      expected: stats.expected,
      currentStreak: stats.currentStreak,
      longestStreak: stats.longestStreak,
    };
  });
  const bestStreak = habitRows.reduce((best, row) => Math.max(best, row.currentStreak), 0);

  const firstDay30 = dates30[0];
  const lastDay30 = dates30[dates30.length - 1];
  const checkIns30 = habitData.logs.filter(
    (log) => log.completion_date >= firstDay30 && log.completion_date <= lastDay30,
  ).length;

  // 10-week contribution grid (Monday-aligned).
  const heatStart = startOfWeekMonday(addDays(today, -63));
  const heatDates = eachDate(heatStart, addDays(heatStart, 69));
  const logged = new Set(habitData.logs.map((log) => `${log.habit_id}|${log.completion_date}`));
  const heatmap = heatDates.map((date) => {
    if (date > today) {
      return { date, scheduled: 0, completed: 0, future: true };
    }
    const scheduledHabits = activeHabits.filter((habit) => isHabitScheduledOn(habit, date));
    const completed = scheduledHabits.filter((habit) =>
      logged.has(`${habit.id}|${date}`),
    ).length;
    return { date, scheduled: scheduledHabits.length, completed, future: false };
  });

  const goalOverview = sortGoalsForDisplay(goals.filter((goal) => goal.status !== "archived")).map(
    (goal) => {
      const progress = calculateGoalProgress(goal, goal.milestones);
      return {
        id: goal.id,
        title: goal.title,
        status: goal.status,
        state: progress.state,
        percent: progress.percent,
        completed: progress.completed,
        total: progress.total,
      };
    },
  );

  const isEmpty = tasks.length === 0 && habitData.habits.length === 0 && goals.length === 0;

  return (
    <ProgressView
      today={today}
      isEmpty={isEmpty}
      activity={activity}
      taskStats={{
        total: taskStats.total,
        completed: taskStats.completed,
        pending: taskStats.pending,
        overdue: taskStats.overdue,
      }}
      completed30={completed30}
      avgRate={avgRate}
      checkIns30={checkIns30}
      bestStreak={bestStreak}
      habitRows={habitRows}
      heatmap={heatmap}
      heatStart={heatStart}
      heatEnd={heatDates[heatDates.length - 1]}
      goals={goalOverview}
    />
  );
}
