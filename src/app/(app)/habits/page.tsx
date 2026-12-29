import type { Metadata } from "next";

import { requireAppContext } from "@/lib/data/auth";
import { loadHabitsWithLogs } from "@/lib/data/queries";
import { getTodayInTimezone } from "@/lib/dates/calendar";

import { HabitsBoard } from "./habits-board";

export const metadata: Metadata = {
  title: "Habits",
  description: "Build routines that stick — check in daily, track streaks, and watch consistency grow.",
};

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function HabitsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string | string[] }>;
}) {
  const { profile } = await requireAppContext();
  const params = await searchParams;
  const today = getTodayInTimezone(profile.timezone || "Africa/Lagos");
  const { habits, logs } = await loadHabitsWithLogs();

  return (
    <HabitsBoard
      habits={habits}
      logs={logs}
      today={today}
      openNew={firstParam(params.new) === "1"}
    />
  );
}
