"use server";

import { actionFailure, getActionContext, validationErrors } from "@/lib/action-helpers";
import type { ActionState } from "@/lib/actions";
import { getTodayInTimezone, startOfWeekMonday } from "@/lib/dates/calendar";
import { revalidateApp } from "@/lib/revalidate";
import { reviewSaveSchema, type ReviewFormValues } from "@/lib/validations/goals";

/**
 * Saves (upserts) the weekly reflection for the week containing `weekStart`.
 * One review per user per week is enforced by a unique constraint.
 */
export async function saveReviewAction(
  values: ReviewFormValues & { weekStart: string },
): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = reviewSaveSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase, user, profile } = context;
  const weekStart = startOfWeekMonday(parsed.data.weekStart);
  const currentWeekStart = startOfWeekMonday(
    getTodayInTimezone(profile.timezone || "Africa/Lagos"),
  );

  if (weekStart > currentWeekStart) {
    return {
      status: "error",
      fieldErrors: { weekStart: ["You can only review the current or a past week."] },
    };
  }

  const data = parsed.data;
  const { error } = await supabase.from("weekly_reviews").upsert(
    {
      user_id: user.id,
      week_start: weekStart,
      accomplishments: data.accomplishments || null,
      challenges: data.challenges || null,
      improvements: data.improvements || null,
    },
    { onConflict: "user_id,week_start" },
  );

  if (error) return actionFailure("reviews.save", error);

  revalidateApp();
  return { status: "success", message: "Weekly review saved. Small insights add up." };
}
