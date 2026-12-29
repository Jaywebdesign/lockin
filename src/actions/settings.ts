"use server";

import { actionFailure, getActionContext, validationErrors } from "@/lib/action-helpers";
import type { ActionState } from "@/lib/actions";
import { revalidateApp } from "@/lib/revalidate";
import {
  profileSettingsSchema,
  type ProfileSettingsInput,
} from "@/lib/validations/settings";

/** Saves profile details and reminder/planning preferences from Settings. */
export async function updateProfileAction(values: ProfileSettingsInput): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = profileSettingsSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase, user } = context;
  const data = parsed.data;

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: data.fullName,
      timezone: data.timezone,
      focus_areas: data.focusAreas,
      daily_planning_time: data.dailyPlanningTime ? `${data.dailyPlanningTime}:00` : null,
      weekly_review_day: data.weeklyReviewDay ? Number(data.weeklyReviewDay) : null,
      weekly_review_time: data.weeklyReviewTime ? `${data.weeklyReviewTime}:00` : null,
    })
    .eq("id", user.id);

  if (error) {
    if (error.code === "23514" || error.message.includes("is_valid_timezone")) {
      return {
        status: "error",
        fieldErrors: { timezone: ["Choose a valid timezone."] },
      };
    }
    return actionFailure("profile.update", error);
  }

  revalidateApp();
  return { status: "success", message: "Preferences saved." };
}
