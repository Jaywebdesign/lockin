import type { Metadata } from "next";

import {
  addDays,
  eachDate,
  formatDateLabel,
  getDateInTimezone,
  getTodayInTimezone,
  startOfWeekMonday,
} from "@/lib/dates/calendar";
import { requireAppContext } from "@/lib/data/auth";
import { loadHabitsWithLogs, loadReviews, loadTasks } from "@/lib/data/queries";

import { ReviewsBoard, type WeekOption, type WeekSummary } from "./reviews-board";

export const metadata: Metadata = {
  title: "Weekly reviews",
  description:
    "A short weekly reflection: what went well, what was hard, and what to try next week.",
};

const WEEKS_BACK = 7;

function weekLabel(start: string, end: string): string {
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const startText = formatDateLabel(start, {
    month: "short",
    day: "numeric",
    ...(start.slice(0, 4) === end.slice(0, 4) ? {} : { year: "numeric" }),
  });
  const endText = sameMonth
    ? formatDateLabel(end, { day: "numeric" })
    : formatDateLabel(end, { month: "short", day: "numeric" });
  return `${startText} – ${endText}`;
}

export default async function ReviewsPage() {
  const { profile } = await requireAppContext();
  const timeZone = profile.timezone || "Africa/Lagos";
  const today = getTodayInTimezone(timeZone);
  const currentWeekStart = startOfWeekMonday(today);

  const [tasks, habitData, reviews] = await Promise.all([
    loadTasks(),
    loadHabitsWithLogs(),
    loadReviews(),
  ]);

  const weeks: WeekOption[] = [];
  const summaries: Record<string, WeekSummary> = {};

  for (let offset = 0; offset <= WEEKS_BACK; offset += 1) {
    const weekStart = addDays(currentWeekStart, -7 * offset);
    const weekEnd = addDays(weekStart, 6);
    const rangeEnd = weekEnd > today ? today : weekEnd;

    const completedTasks = tasks.filter(
      (task) =>
        task.status === "completed" &&
        task.completed_at &&
        getDateInTimezone(task.completed_at, timeZone) >= weekStart &&
        getDateInTimezone(task.completed_at, timeZone) <= weekEnd,
    ).length;

    const datedTasks = tasks.filter(
      (task) => task.due_date && task.due_date >= weekStart && task.due_date <= weekEnd,
    );
    const dueCompleted = datedTasks.filter((task) => task.status === "completed").length;
    const rate = datedTasks.length > 0 ? Math.round((dueCompleted / datedTasks.length) * 100) : null;
    const checkIns = habitData.logs.filter(
      (log) => log.completion_date >= weekStart && log.completion_date <= weekEnd,
    ).length;

    const label = weekLabel(weekStart, weekEnd);
    const review = reviews.find((item) => item.week_start === weekStart);

    weeks.push({
      weekStart,
      weekEnd,
      rangeEnd,
      label,
      rangeLabel: label,
      isCurrent: offset === 0,
      hasReview: Boolean(review),
    });

    summaries[weekStart] = {
      completedTasks,
      checkIns,
      rate,
      datedTotal: datedTasks.length,
      totalDays: eachDate(weekStart, rangeEnd).length,
    };
  }

  return (
    <ReviewsBoard
      weeks={weeks}
      summaries={summaries}
      reviews={reviews.map((review) => ({
        id: review.id,
        week_start: review.week_start,
        accomplishments: review.accomplishments ?? "",
        challenges: review.challenges ?? "",
        improvements: review.improvements ?? "",
        updated_at: review.updated_at,
      }))}
      currentWeekStart={currentWeekStart}
      today={today}
    />
  );
}
