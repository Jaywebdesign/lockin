import type { Metadata } from "next";

import { requireAppContext } from "@/lib/data/auth";
import { loadGoals } from "@/lib/data/queries";
import { getTodayInTimezone } from "@/lib/dates/calendar";

import { GoalsBoard } from "./goals-board";

export const metadata: Metadata = {
  title: "Goals",
  description: "Every goal you're working toward, with milestone progress at a glance.",
};

export default async function GoalsPage() {
  const { profile } = await requireAppContext();
  const today = getTodayInTimezone(profile.timezone || "Africa/Lagos");
  const goals = await loadGoals();

  return <GoalsBoard goals={goals} today={today} />;
}
