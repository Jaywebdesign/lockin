import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { sortTasksForList } from "@/lib/calculations/progress";
import { requireAppContext } from "@/lib/data/auth";
import { loadGoal, loadTasks } from "@/lib/data/queries";
import { getTodayInTimezone } from "@/lib/dates/calendar";

import { GoalDetail } from "./goal-detail";

export const metadata: Metadata = {
  title: "Goal",
  description: "Goal details, milestones, and the tasks moving it forward.",
};

export default async function GoalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { profile } = await requireAppContext();
  const { id } = await params;
  const today = getTodayInTimezone(profile.timezone || "Africa/Lagos");

  const [goal, allTasks] = await Promise.all([loadGoal(id), loadTasks()]);
  if (!goal) notFound();

  const tasks = sortTasksForList(
    allTasks.filter((task) => task.goal_id === goal.id),
    today,
  );

  return <GoalDetail goal={goal} tasks={tasks} today={today} />;
}
