import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/domain";

export type AuthContext = {
  user: User;
  profile: Profile | null;
};

/**
 * Resolves the signed-in user and their profile for the current request.
 * Deduplicated per request via React `cache()`.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("[auth] failed to load profile:", error.message);
  }

  return { user, profile: (profile as Profile | null) ?? null };
});

/** Redirects to login when there is no authenticated user. */
export async function requireUser(): Promise<AuthContext> {
  const context = await getAuthContext();
  if (!context) redirect("/login");
  return context;
}

/**
 * Guard for authenticated app pages: requires a signed-in user with a
 * completed onboarding step. Unauthenticated visitors go to login; signed-in
 * users who haven't finished onboarding go to /onboarding.
 */
export async function requireAppContext(): Promise<{ user: User; profile: Profile }> {
  const context = await getAuthContext();
  if (!context) redirect("/login");

  if (!context.profile || !context.profile.onboarding_completed_at) {
    redirect("/onboarding");
  }

  return { user: context.user, profile: context.profile };
}
