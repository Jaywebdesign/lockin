import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { getAuthContext } from "@/lib/data/auth";
import { normalizeTime } from "@/lib/dates/calendar";
import { getRuntimeTimezone, listTimezones } from "@/lib/dates/timezone";
import { isSupabaseConfigured, SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/config";

import { OnboardingWizard } from "./onboarding-wizard";

export const metadata: Metadata = {
  title: "Welcome",
  description: "A quick setup so LockIn fits how you plan your days and weeks.",
};

export default async function OnboardingPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-md space-y-5 rounded-3xl bg-card/80 p-7 text-center ring-1 ring-border/70 soft-shadow">
          <h1 className="text-xl font-semibold tracking-tight">Almost there</h1>
          <FormMessage status="error" message={SUPABASE_SETUP_MESSAGE} />
          <Button asChild variant="outline" className="h-11 rounded-full">
            <Link href="/">Back home</Link>
          </Button>
        </div>
      </div>
    );
  }

  const context = await getAuthContext();
  if (!context) redirect("/login?next=/onboarding");
  if (context.profile?.onboarding_completed_at) redirect("/dashboard");

  const metaName =
    typeof context.user.user_metadata?.full_name === "string"
      ? context.user.user_metadata.full_name
      : "";

  return (
    <OnboardingWizard
      timezones={listTimezones()}
      defaults={{
        fullName: context.profile?.full_name || metaName,
        timezone: context.profile?.timezone || getRuntimeTimezone(),
        dailyPlanningTime: normalizeTime(context.profile?.daily_planning_time) ?? "",
        weeklyReviewDay: context.profile?.weekly_review_day
          ? String(context.profile.weekly_review_day)
          : "",
        weeklyReviewTime: normalizeTime(context.profile?.weekly_review_time) ?? "",
      }}
    />
  );
}
