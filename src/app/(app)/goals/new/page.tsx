import type { Metadata } from "next";

import { requireAppContext } from "@/lib/data/auth";
import { getTodayInTimezone } from "@/lib/dates/calendar";

import { GoalCreateForm } from "./goal-create-form";

export const metadata: Metadata = {
  title: "New goal",
  description: "Set a goal, choose a target date, and break it into milestones.",
};

export default async function NewGoalPage() {
  const { profile } = await requireAppContext();
  const today = getTodayInTimezone(profile.timezone || "Africa/Lagos");

  return <GoalCreateForm today={today} />;
}
