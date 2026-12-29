/** Shared server-side helpers used by the app's Server Actions. */

import { z } from "zod";

import type { ActionState } from "@/lib/actions";
import { isSupabaseConfigured, SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/domain";

export type ActionUser = {
  id: string;
  email: string | null;
};

export type ActionSuccessContext = {
  ok: true;
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: ActionUser;
  profile: Profile;
};

export type ActionErrorContext = {
  ok: false;
  state: ActionState;
};

export function validationErrors(error: z.ZodError): Record<string, string[] | undefined> {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

export const SESSION_EXPIRED_MESSAGE =
  "Your session has expired. Log in again in another tab, then retry.";

/**
 * Verifies that Supabase is configured and the caller is signed in, and loads
 * their profile (falling back to safe defaults if the profile row is missing).
 * Every feature Server Action starts here so user identity never comes from
 * the client.
 */
export async function getActionContext(): Promise<ActionSuccessContext | ActionErrorContext> {
  if (!isSupabaseConfigured()) {
    return { ok: false, state: { status: "error", message: SUPABASE_SETUP_MESSAGE } };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { ok: false, state: { status: "error", message: SESSION_EXPIRED_MESSAGE } };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[actions] failed to load profile:", profileError.message);
  }

  const resolvedProfile: Profile =
    (profile as unknown as Profile | null) ??
    ({
      id: user.id,
      full_name: null,
      timezone: "Africa/Lagos",
      focus_areas: [],
      daily_planning_time: null,
      weekly_review_day: null,
      weekly_review_time: null,
      onboarding_completed_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } satisfies Profile);

  return {
    ok: true,
    supabase,
    user: { id: user.id, email: user.email ?? null },
    profile: resolvedProfile,
  };
}

/** True when the signed-in user has finished onboarding. */
export function isOnboardingComplete(profile: Profile | null | undefined): boolean {
  return Boolean(profile?.onboarding_completed_at);
}

/** Logs a database failure without exposing user content or secrets. */
export function actionFailure(scope: string, error: { message?: string; code?: string }): ActionState {
  console.error(`[actions:${scope}]`, error.code ?? "", error.message ?? "");
  return {
    status: "error",
    message: "Something went wrong on our side. Please try again in a moment.",
  };
}
