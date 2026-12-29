/**
 * Domain types mirroring the Supabase schema in `supabase/migrations`.
 * Replace or supplement with generated types once the project is connected
 * (`npm run db:types`).
 */

export type GoalStatus = "active" | "paused" | "completed" | "archived";
export type MilestoneStatus = "pending" | "in_progress" | "completed";
export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "pending" | "completed";
export type HabitFrequency = "daily" | "weekly";
export type NotificationType = "task" | "habit" | "goal" | "system";
export type NotificationStatus = "pending" | "sent" | "failed" | "cancelled";

export const GOAL_STATUSES: GoalStatus[] = ["active", "paused", "completed", "archived"];
export const MILESTONE_STATUSES: MilestoneStatus[] = ["pending", "in_progress", "completed"];
export const TASK_PRIORITIES: TaskPriority[] = ["low", "medium", "high"];
export const TASK_STATUSES: TaskStatus[] = ["pending", "completed"];
export const HABIT_FREQUENCIES: HabitFrequency[] = ["daily", "weekly"];
export const NOTIFICATION_TYPES: NotificationType[] = ["task", "habit", "goal", "system"];

export interface Profile {
  id: string;
  full_name: string | null;
  timezone: string;
  focus_areas: string[];
  daily_planning_time: string | null;
  weekly_review_day: number | null;
  weekly_review_time: string | null;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  start_date: string;
  target_date: string;
  status: GoalStatus;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  goal_id: string;
  user_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  status: MilestoneStatus;
  position: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  goal_id: string | null;
  milestone_id: string | null;
  title: string;
  description: string | null;
  due_date: string | null;
  due_time: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  completed_at: string | null;
  reminder_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Habit {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  frequency: HabitFrequency;
  target_days: number[];
  reminder_time: string | null;
  start_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  user_id: string;
  completion_date: string;
  completed_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  scheduled_at: string | null;
  sent_at: string | null;
  read_at: string | null;
  status: NotificationStatus;
  related_task_id: string | null;
  related_goal_id: string | null;
  created_at: string;
}

export interface WeeklyReview {
  id: string;
  user_id: string;
  week_start: string;
  accomplishments: string | null;
  challenges: string | null;
  improvements: string | null;
  created_at: string;
  updated_at: string;
}

/** Goal joined with its ordered milestones. */
export type GoalWithMilestones = Goal & { milestones: Milestone[] };

/** Option passed to task forms for linking. */
export interface GoalOption {
  id: string;
  title: string;
  status: GoalStatus;
  target_date: string;
  milestones: MilestoneOption[];
}

export interface MilestoneOption {
  id: string;
  goal_id: string;
  title: string;
  status: MilestoneStatus;
}

/** Task with resolved goal / milestone labels for display. */
export type TaskView = Task & {
  goalTitle: string | null;
  milestoneTitle: string | null;
  goalStatus: GoalStatus | null;
};
