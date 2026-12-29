"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import type { ActionState } from "@/lib/actions";
import {
  isSupabaseConfigured,
  SUPABASE_SETUP_MESSAGE,
} from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { onboardingSchema, type OnboardingInput } from "@/lib/validations/onboarding";

function validationErrors(error: z.ZodError): Record<string, string[] | undefined> {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

function configError(): ActionState | null {
  return isSupabaseConfigured()
    ? null
    : { status: "error", message: SUPABASE_SETUP_MESSAGE };
}

/**
 * Saves the onboarding answers to the user's profile and marks onboarding
 * as completed. Uses an upsert scoped to the signed-in user's id; RLS makes
 * sure only their own row can be written.
 */
export async function completeOnboardingAction(values: OnboardingInput): Promise<ActionState> {
  const missingConfig = configError();
  if (missingConfig) return missingConfig;

  const parsed = onboardingSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/onboarding");
  }

  const data = parsed.data;
  const { error } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      full_name: data.fullName,
      timezone: data.timezone,
      focus_areas: data.focusAreas,
      daily_planning_time: data.dailyPlanningTime ? `${data.dailyPlanningTime}:00` : null,
      weekly_review_day: data.weeklyReviewDay ? Number(data.weeklyReviewDay) : null,
      weekly_review_time: data.weeklyReviewTime ? `${data.weeklyReviewTime}:00` : null,
      onboarding_completed_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (error) {
    console.error("[onboarding] save failed:", error.message);
    return { status: "error", message: "We couldn't save your profile. Please try again." };
  }

  // Seed one friendly welcome notification (only if the inbox is empty).
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  if (!count) {
    const { error: notifyError } = await supabase.from("notifications").insert({
      user_id: user.id,
      title: "Welcome to LockIn",
      message:
        "Start with one goal: break it into milestones, then add the first task you can do today.",
      type: "system",
      status: "sent",
      sent_at: new Date().toISOString(),
    });
    if (notifyError) {
      console.error("[onboarding] welcome notification failed:", notifyError.message);
    }
  }

  redirect("/dashboard");
}

/** Lets the user skip onboarding; it stays marked as completed so we don't nag. */
export async function skipOnboardingAction(): Promise<ActionState> {
  const missingConfig = configError();
  if (missingConfig) return missingConfig;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/onboarding");
  }

  const { error } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      onboarding_completed_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (error) {
    console.error("[onboarding] skip failed:", error.message);
    return { status: "error", message: "We couldn't skip right now. Please try again." };
  }

  redirect("/dashboard");
}
