import { isHabitScheduledOn } from "@/lib/calculations/habits";
import type { AuthContext } from "@/lib/data/auth";
import {
  getTimeInTimezone,
  getTodayInTimezone,
  isoWeekday,
  localDateTimeToUtc,
  relativeDayLabel,
  startOfWeekMonday,
  toTimeInput,
} from "@/lib/dates/calendar";
import { createClient } from "@/lib/supabase/server";
import type { AppNotification, Habit, NotificationType } from "@/types/domain";

export type NotificationFeed = {
  notifications: AppNotification[];
  unreadCount: number;
};

type ReminderHabit = Pick<Habit, "id" | "title" | "frequency" | "target_days" | "start_date" | "reminder_time">;

type NotificationInsert = {
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  scheduled_at: string | null;
  sent_at: string;
  status: "sent";
  related_task_id: string | null;
  related_goal_id: string | null;
  dedupe_key: string;
};

type ExistingNotification = {
  type: NotificationType;
  title: string;
  related_task_id: string | null;
  created_at: string;
};

function habitReminderTitle(title: string): string {
  return `Habit reminder: ${title}`.slice(0, 200);
}

/**
 * Creates in-app reminder records for the user's configured preferences.
 *
 * This is the "server-side scheduler" step for the MVP: it is idempotent per
 * local day (each task, habit, daily planning nudge, and weekly review nudge
 * produces at most one notification per local day / week) and is invoked when
 * the notification feed is requested. Nothing is sent externally — these are
 * in-app records only.
 */
export async function syncReminderNotifications(context: AuthContext): Promise<void> {
  const { user, profile } = context;
  if (!profile) return;

  const timeZone = profile.timezone || "Africa/Lagos";
  const supabase = await createClient();
  const now = new Date();
  const nowIso = now.toISOString();
  const today = getTodayInTimezone(timeZone, now);
  const localTime = getTimeInTimezone(nowIso, timeZone);
  const dayStartIso = localDateTimeToUtc(today, "00:00", timeZone).toISOString();
  const weekStartDate = startOfWeekMonday(today);
  const weekStartIso = localDateTimeToUtc(weekStartDate, "00:00", timeZone).toISOString();

  const [existingResult, tasksResult, habitsResult, logsResult] = await Promise.all([
    supabase
      .from("notifications")
      .select("type, title, related_task_id, created_at")
      .eq("user_id", user.id)
      .gte("created_at", weekStartIso),
    supabase
      .from("tasks")
      .select("id, title, due_date, reminder_at")
      .eq("status", "pending")
      .not("reminder_at", "is", null)
      .lte("reminder_at", nowIso),
    supabase
      .from("habits")
      .select("id, title, frequency, target_days, start_date, reminder_time")
      .eq("is_active", true)
      .not("reminder_time", "is", null),
    supabase.from("habit_logs").select("habit_id").eq("completion_date", today),
  ]);

  // Without the existing records we can't deduplicate, so skip this pass.
  if (existingResult.error) {
    console.error("[reminders] could not read existing notifications:", existingResult.error.message);
    return;
  }

  const existing = (existingResult.data ?? []) as ExistingNotification[];
  const todayRows = existing.filter((row) => row.created_at >= dayStartIso);
  const hasToday = (predicate: (row: ExistingNotification) => boolean) => todayRows.some(predicate);
  const hasThisWeek = (predicate: (row: ExistingNotification) => boolean) => existing.some(predicate);

  const inserts: NotificationInsert[] = [];

  // 1. Task reminders whose time has arrived and that are still pending.
  const pendingTasks = (tasksResult.data ?? []) as unknown as {
    id: string;
    title: string;
    due_date: string | null;
    reminder_at: string | null;
  }[];
  for (const task of pendingTasks) {
    if (!task.reminder_at) continue;
    const alreadySent = hasToday(
      (row) => row.type === "task" && row.title === "Task reminder" && row.related_task_id === task.id,
    );
    if (alreadySent) continue;

    const dueText = task.due_date
      ? ` It's due ${relativeDayLabel(task.due_date, today).toLowerCase()}.`
      : "";
    inserts.push({
      user_id: user.id,
      title: "Task reminder",
      message: `“${task.title}” is still waiting for you.${dueText}`,
      type: "task",
      scheduled_at: task.reminder_at,
      sent_at: nowIso,
      status: "sent",
      related_task_id: task.id,
      related_goal_id: null,
      dedupe_key: `task-reminder:${task.id}:${today}`,
    });
  }

  // 2. Habit nudges for scheduled habits not yet checked in today.
  const completedHabitIds = new Set(
    ((logsResult.data ?? []) as { habit_id: string }[]).map((log) => log.habit_id),
  );
  const habits = (habitsResult.data ?? []) as unknown as ReminderHabit[];
  for (const habit of habits) {
    const reminderTime = toTimeInput(habit.reminder_time);
    if (!reminderTime || reminderTime > localTime) continue;
    if (!isHabitScheduledOn(habit, today)) continue;
    if (completedHabitIds.has(habit.id)) continue;

    const title = habitReminderTitle(habit.title);
    if (hasToday((row) => row.type === "habit" && row.title === title)) continue;

    inserts.push({
      user_id: user.id,
      title,
      message: "A small check-in keeps your streak alive.",
      type: "habit",
      scheduled_at: localDateTimeToUtc(today, reminderTime, timeZone).toISOString(),
      sent_at: nowIso,
      status: "sent",
      related_task_id: null,
      related_goal_id: null,
      dedupe_key: `habit-reminder:${habit.id}:${today}`,
    });
  }

  // 3. Daily planning nudge.
  const planningTime = toTimeInput(profile.daily_planning_time);
  if (
    planningTime &&
    planningTime <= localTime &&
    !hasToday((row) => row.type === "system" && row.title === "Plan your day")
  ) {
    inserts.push({
      user_id: user.id,
      title: "Plan your day",
      message: "Take a quiet minute to choose your top priorities for today.",
      type: "system",
      scheduled_at: localDateTimeToUtc(today, planningTime, timeZone).toISOString(),
      sent_at: nowIso,
      status: "sent",
      related_task_id: null,
      related_goal_id: null,
      dedupe_key: `plan-day:${today}`,
    });
  }

  // 4. Weekly review nudge on the chosen day, once per week.
  const reviewDay = profile.weekly_review_day;
  const reviewTime = toTimeInput(profile.weekly_review_time);
  if (
    reviewDay &&
    isoWeekday(today) === reviewDay &&
    reviewTime &&
    reviewTime <= localTime &&
    !hasThisWeek((row) => row.type === "system" && row.title === "Weekly review")
  ) {
    inserts.push({
      user_id: user.id,
      title: "Weekly review",
      message: "Reflect on what worked this week and choose your focus for the next one.",
      type: "system",
      scheduled_at: localDateTimeToUtc(today, reviewTime, timeZone).toISOString(),
      sent_at: nowIso,
      status: "sent",
      related_task_id: null,
      related_goal_id: null,
      dedupe_key: `weekly-review:${weekStartDate}`,
    });
  }

  if (inserts.length === 0) return;

  // The unique (user_id, dedupe_key) index makes concurrent syncs harmless.
  const { error } = await supabase
    .from("notifications")
    .upsert(inserts, { onConflict: "user_id,dedupe_key", ignoreDuplicates: true });
  if (error) {
    console.error("[reminders] could not create notifications:", error.message);
  }
}

/** Syncs due reminders, then returns the latest feed plus the unread count. */
export async function getNotificationFeed(context: AuthContext): Promise<NotificationFeed> {
  try {
    await syncReminderNotifications(context);
  } catch (error) {
    console.error("[reminders] sync failed:", error instanceof Error ? error.message : "unknown error");
  }

  const supabase = await createClient();
  const [listResult, countResult] = await Promise.all([
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(60),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null),
  ]);

  if (listResult.error) {
    console.error("[notifications] list failed:", listResult.error.message);
    return { notifications: [], unreadCount: 0 };
  }

  return {
    notifications: (listResult.data ?? []) as unknown as AppNotification[],
    unreadCount: countResult.count ?? 0,
  };
}
