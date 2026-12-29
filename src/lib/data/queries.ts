import { createClient } from "@/lib/supabase/server";
import { sortMilestones } from "@/lib/sorting";
import type {
  AppNotification,
  GoalOption,
  GoalStatus,
  GoalWithMilestones,
  Habit,
  HabitLog,
  Task,
  TaskView,
  WeeklyReview,
} from "@/types/domain";

/**
 * Read helpers for authenticated pages. Every query runs through the
 * user-scoped Supabase client, so RLS guarantees only the signed-in user's
 * rows are returned. Errors are thrown so the route error boundary can show
 * a recovery screen instead of silently rendering empty data.
 */

export async function loadGoals(): Promise<GoalWithMilestones[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("goals")
    .select("*, milestones(*)")
    .order("created_at", { ascending: false })
    .order("position", { ascending: true, referencedTable: "milestones" });

  if (error) {
    console.error("[data:goals] load failed:", error.message);
    throw new Error("We couldn't load your goals.");
  }

  const goals = (data ?? []) as unknown as GoalWithMilestones[];
  return goals.map((goal) => ({
    ...goal,
    milestones: sortMilestones(goal.milestones ?? []),
  }));
}

export async function loadGoal(id: string): Promise<GoalWithMilestones | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("goals")
    .select("*, milestones(*)")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[data:goals] load one failed:", error.message);
    throw new Error("We couldn't load this goal.");
  }

  if (!data) return null;
  const goal = data as unknown as GoalWithMilestones;
  return { ...goal, milestones: sortMilestones(goal.milestones ?? []) };
}

export async function loadGoalOptions(): Promise<GoalOption[]> {
  const goals = await loadGoals();
  return goals.map((goal) => ({
    id: goal.id,
    title: goal.title,
    status: goal.status,
    target_date: goal.target_date,
    milestones: goal.milestones.map((milestone) => ({
      id: milestone.id,
      goal_id: milestone.goal_id,
      title: milestone.title,
      status: milestone.status,
    })),
  }));
}

/** All tasks joined with their goal/milestone labels for display. */
export async function loadTasks(): Promise<TaskView[]> {
  const supabase = await createClient();
  const [tasksResult, goalsResult, milestonesResult] = await Promise.all([
    supabase.from("tasks").select("*").order("created_at", { ascending: false }),
    supabase.from("goals").select("id, title, status"),
    supabase.from("milestones").select("id, title"),
  ]);

  if (tasksResult.error) {
    console.error("[data:tasks] load failed:", tasksResult.error.message);
    throw new Error("We couldn't load your tasks.");
  }
  if (goalsResult.error || milestonesResult.error) {
    console.error(
      "[data:tasks] related labels failed:",
      goalsResult.error?.message ?? milestonesResult.error?.message,
    );
  }

  const goals = new Map(
    ((goalsResult.data ?? []) as { id: string; title: string; status: GoalStatus }[]).map((goal) => [
      goal.id,
      goal,
    ]),
  );
  const milestones = new Map(
    ((milestonesResult.data ?? []) as { id: string; title: string }[]).map((milestone) => [
      milestone.id,
      milestone,
    ]),
  );

  return ((tasksResult.data ?? []) as unknown as Task[]).map((task) => {
    const goal = task.goal_id ? goals.get(task.goal_id) : undefined;
    return {
      ...task,
      goalTitle: goal?.title ?? null,
      milestoneTitle: task.milestone_id ? (milestones.get(task.milestone_id)?.title ?? null) : null,
      goalStatus: goal?.status ?? null,
    } satisfies TaskView;
  });
}

export async function loadHabitsWithLogs(): Promise<{ habits: Habit[]; logs: HabitLog[] }> {
  const supabase = await createClient();
  const [habitsResult, logsResult] = await Promise.all([
    supabase.from("habits").select("*").order("created_at", { ascending: true }),
    supabase
      .from("habit_logs")
      .select("*")
      .order("completion_date", { ascending: false })
      .limit(5000),
  ]);

  if (habitsResult.error) {
    console.error("[data:habits] load failed:", habitsResult.error.message);
    throw new Error("We couldn't load your habits.");
  }
  if (logsResult.error) {
    console.error("[data:habits] logs load failed:", logsResult.error.message);
    throw new Error("We couldn't load your habit check-ins.");
  }

  return {
    habits: (habitsResult.data ?? []) as unknown as Habit[],
    logs: (logsResult.data ?? []) as unknown as HabitLog[],
  };
}

export async function loadReviews(): Promise<WeeklyReview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("weekly_reviews")
    .select("*")
    .order("week_start", { ascending: false });

  if (error) {
    console.error("[data:reviews] load failed:", error.message);
    throw new Error("We couldn't load your reviews.");
  }

  return (data ?? []) as unknown as WeeklyReview[];
}

export async function loadNotifications(limit = 40): Promise<AppNotification[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[data:notifications] load failed:", error.message);
    return [];
  }

  return (data ?? []) as unknown as AppNotification[];
}
