import type { Metadata } from "next";

import { requireAppContext } from "@/lib/data/auth";
import { loadGoalOptions, loadTasks } from "@/lib/data/queries";
import { getTodayInTimezone } from "@/lib/dates/calendar";

import { TasksBoard } from "./tasks-board";

export const metadata: Metadata = {
  title: "Tasks",
  description: "Everything on your list — filter by today, upcoming, overdue, or completed.",
};

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string | string[]; goal?: string | string[] }>;
}) {
  const { profile } = await requireAppContext();
  const params = await searchParams;
  const timeZone = profile.timezone || "Africa/Lagos";
  const today = getTodayInTimezone(timeZone);
  const [tasks, goalOptions] = await Promise.all([loadTasks(), loadGoalOptions()]);

  return (
    <TasksBoard
      tasks={tasks}
      goalOptions={goalOptions}
      today={today}
      timeZone={timeZone}
      openNew={firstParam(params.new) === "1"}
      initialGoalId={firstParam(params.goal)}
    />
  );
}
