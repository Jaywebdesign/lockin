"use server";

import { z } from "zod";

import { actionFailure, getActionContext, validationErrors } from "@/lib/action-helpers";
import type { ActionState } from "@/lib/actions";
import { isHabitScheduledOn } from "@/lib/calculations/habits";
import { getTodayInTimezone } from "@/lib/dates/calendar";
import { revalidateApp } from "@/lib/revalidate";
import {
  habitActiveSchema,
  habitCheckInSchema,
  habitCreateSchema,
  habitUpdateSchema,
  idSchema,
  type HabitFormValues,
} from "@/lib/validations/goals";
import type { HabitFrequency } from "@/types/domain";

const deleteSchema = z.object({ id: idSchema });

type HabitPayload = {
  title: string;
  description: string | null;
  frequency: HabitFrequency;
  target_days: number[];
  reminder_time: string | null;
  start_date: string;
};

/** Normalises habit form values for the database. Daily habits store no target days. */
function habitPayload(data: HabitFormValues): HabitPayload {
  const frequency = data.frequency as HabitFrequency;
  const targetDays =
    frequency === "weekly" ? [...new Set(data.targetDays)].sort((a, b) => a - b) : [];

  return {
    title: data.title,
    description: data.description || null,
    frequency,
    target_days: targetDays,
    reminder_time: data.reminderTime ? `${data.reminderTime}:00` : null,
    start_date: data.startDate,
  };
}

/** Creates a habit with a daily or selected-weekday schedule. */
export async function createHabitAction(values: HabitFormValues): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = habitCreateSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase, user } = context;
  const { error } = await supabase.from("habits").insert({
    user_id: user.id,
    ...habitPayload(parsed.data),
  });

  if (error) return actionFailure("habits.create", error);

  revalidateApp();
  return { status: "success", message: "Habit created. One day at a time." };
}

/** Updates a habit's name, schedule, reminder time or start date. */
export async function updateHabitAction(
  values: HabitFormValues & { id: string },
): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = habitUpdateSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const { error } = await supabase
    .from("habits")
    .update(habitPayload(parsed.data))
    .eq("id", parsed.data.id);

  if (error) return actionFailure("habits.update", error);

  revalidateApp();
  return { status: "success", message: "Habit updated." };
}

/**
 * Records today's check-in for a habit, or removes it if already recorded.
 * Uses the user's local date and relies on the unique (habit_id,
 * completion_date) constraint to prevent duplicates.
 */
export async function toggleHabitCheckInAction(values: { habitId: string }): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = habitCheckInSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase, user, profile } = context;
  const today = getTodayInTimezone(profile.timezone || "Africa/Lagos");
  const habitId = parsed.data.habitId;

  const { data: habit, error: habitError } = await supabase
    .from("habits")
    .select("id, frequency, target_days, start_date, is_active")
    .eq("id", habitId)
    .maybeSingle();

  if (habitError) return actionFailure("habits.checkin.load", habitError);
  if (!habit) return { status: "error", message: "That habit no longer exists." };

  const { data: existing, error: existingError } = await supabase
    .from("habit_logs")
    .select("id")
    .eq("habit_id", habitId)
    .eq("completion_date", today)
    .maybeSingle();

  if (existingError) return actionFailure("habits.checkin.find", existingError);

  if (existing) {
    const { error } = await supabase.from("habit_logs").delete().eq("id", existing.id);
    if (error) return actionFailure("habits.checkin.remove", error);
    revalidateApp();
    return { status: "success", message: "Check-in removed." };
  }

  if (!habit.is_active) {
    return { status: "error", message: "Resume this habit before checking in." };
  }

  const scheduled = isHabitScheduledOn(
    {
      frequency: habit.frequency,
      target_days: (habit.target_days ?? []) as number[],
      start_date: habit.start_date,
    },
    today,
  );

  if (!scheduled) {
    return { status: "error", message: "This habit isn't scheduled for today." };
  }

  const { error } = await supabase.from("habit_logs").insert({
    habit_id: habitId,
    user_id: user.id,
    completion_date: today,
  });

  if (error) {
    // Another tab or request already checked in for today: that's success.
    if (error.code === "23505") {
      revalidateApp();
      return { status: "success", message: "Already checked in for today." };
    }
    return actionFailure("habits.checkin.create", error);
  }

  revalidateApp();
  return { status: "success", message: "Checked in. Keep the streak going." };
}

/** Pauses or reactivates a habit. History and streaks are preserved. */
export async function setHabitActiveAction(values: {
  id: string;
  isActive: boolean;
}): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = habitActiveSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const { error } = await supabase
    .from("habits")
    .update({ is_active: parsed.data.isActive })
    .eq("id", parsed.data.id);

  if (error) return actionFailure("habits.active", error);

  revalidateApp();
  return {
    status: "success",
    message: parsed.data.isActive ? "Habit resumed." : "Habit paused. Your history is kept.",
  };
}

/** Permanently deletes a habit and its check-ins. */
export async function deleteHabitAction(values: { id: string }): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = deleteSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const { error } = await supabase.from("habits").delete().eq("id", parsed.data.id);
  if (error) return actionFailure("habits.delete", error);

  revalidateApp();
  return { status: "success", message: "Habit deleted." };
}
