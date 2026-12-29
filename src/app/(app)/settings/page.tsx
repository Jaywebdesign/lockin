import type { Metadata } from "next";
import { BellRing, LogOut, Mail, ShieldCheck, UserRound } from "lucide-react";

import { signOutAction } from "@/actions/auth";
import { InstallAppCard } from "@/components/pwa/install-app-card";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAppContext } from "@/lib/data/auth";
import { formatDateLabel, toTimeInput } from "@/lib/dates/calendar";
import { listTimezones } from "@/lib/dates/timezone";
import { isFocusAreaId } from "@/lib/validations/onboarding";
import type { ProfileSettingsInput } from "@/lib/validations/settings";
import type { Profile } from "@/types/domain";

import { PasswordForm } from "./password-form";
import { ProfileSettingsForm } from "./profile-settings-form";

export const metadata: Metadata = {
  title: "Settings",
  description: "Your profile, timezone, planning rhythm, and account security.",
};

const CARD =
  "rounded-3xl border-0 ring-1 ring-border/70 ambient-panel soft-shadow [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]";

function reviewDayValue(value: number | null): ProfileSettingsInput["weeklyReviewDay"] {
  if (value !== null && value >= 1 && value <= 7) {
    return String(value) as ProfileSettingsInput["weeklyReviewDay"];
  }
  return "";
}

function profileToSettingsDefaults(profile: Profile | null): ProfileSettingsInput {
  return {
    fullName: profile?.full_name ?? "",
    timezone: profile?.timezone || "Africa/Lagos",
    focusAreas: (profile?.focus_areas ?? []).filter(isFocusAreaId),
    dailyPlanningTime: toTimeInput(profile?.daily_planning_time),
    weeklyReviewDay: reviewDayValue(profile?.weekly_review_day ?? null),
    weeklyReviewTime: toTimeInput(profile?.weekly_review_time),
  };
}

export default async function SettingsPage() {
  const { user, profile } = await requireAppContext();
  const email = user.email ?? "";
  const joined = profile?.created_at
    ? formatDateLabel(profile.created_at.slice(0, 10), {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Make it yours"
        title="Settings"
        description="How LockIn greets you, keeps time, and nudges you — plus your account security."
      />

      <div className="grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <Card className={CARD}>
            <CardHeader className="flex flex-row items-start gap-3 space-y-0">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <UserRound className="size-[18px]" />
              </span>
              <div className="space-y-1">
                <CardTitle className="text-lg font-semibold tracking-tight">
                  Profile &amp; preferences
                </CardTitle>
                <CardDescription>
                  Your name, timezone, focus areas, and the rhythm of your reminders.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <ProfileSettingsForm
                defaults={profileToSettingsDefaults(profile)}
                timezones={listTimezones()}
              />
            </CardContent>
          </Card>

          <Card className={CARD}>
            <CardHeader className="flex flex-row items-start gap-3 space-y-0">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--chart-4)_15%,transparent)] text-[color:color-mix(in_oklab,var(--chart-4)_62%,var(--foreground))]">
                <ShieldCheck className="size-[18px]" />
              </span>
              <div className="space-y-1">
                <CardTitle className="text-lg font-semibold tracking-tight">
                  Password
                </CardTitle>
                <CardDescription>
                  Confirm your current password, then choose a new one.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <PasswordForm />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <InstallAppCard />

          <Card className={CARD}>
            <CardHeader className="space-y-1">
              <CardTitle className="text-lg font-semibold tracking-tight">
                Account
              </CardTitle>
              <CardDescription>Signed in as</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center gap-3 rounded-2xl bg-card/70 p-4 ring-1 ring-border/60">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Mail className="size-[18px]" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {email || "No email on file"}
                  </p>
                  {joined ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">With LockIn since {joined}</p>
                  ) : null}
                </div>
              </div>

              <form action={signOutAction}>
                <Button
                  type="submit"
                  variant="outline"
                  className="h-11 w-full rounded-full bg-card/60 px-5"
                >
                  <LogOut className="size-4" />
                  Sign out
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className={CARD}>
            <CardHeader className="flex flex-row items-start gap-3 space-y-0">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--chart-5)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-5)_75%,var(--foreground))]">
                <BellRing className="size-[18px]" />
              </span>
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold tracking-tight">
                  How reminders work
                </CardTitle>
                <CardDescription>Quiet nudges, never noise.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p>
                LockIn keeps reminders inside the app, in the bell at the top of every screen.
                Task and habit reminders, your daily planning nudge, and the weekly review
                invitation all land there once their time arrives.
              </p>
              <ul className="space-y-2 text-xs">
                <li className="flex gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  <span>
                    <span className="font-medium text-foreground">Tasks:</span> set a reminder
                    date and time when adding or editing a task.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  <span>
                    <span className="font-medium text-foreground">Habits:</span> a reminder
                    appears if you haven&apos;t checked in by the habit&apos;s reminder time.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  <span>
                    <span className="font-medium text-foreground">Planning &amp; reviews:</span>{" "}
                    follow the times set in your preferences above.
                  </span>
                </li>
              </ul>
              <p className="text-xs">
                Email delivery isn&apos;t connected yet — everything stays in your bell.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
