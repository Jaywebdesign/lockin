import { z } from "zod";

import { isValidTimezone } from "@/lib/dates/timezone";
import { FOCUS_AREA_IDS } from "@/lib/validations/onboarding";

const timeField = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:MM format")
  .or(z.literal(""));

export const profileSettingsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your name")
    .max(120, "Name is too long"),
  timezone: z
    .string()
    .trim()
    .min(1, "Choose your timezone")
    .refine(isValidTimezone, "Choose a valid timezone"),
  focusAreas: z.array(z.enum(FOCUS_AREA_IDS)).max(FOCUS_AREA_IDS.length),
  dailyPlanningTime: timeField,
  weeklyReviewDay: z.enum(["", "1", "2", "3", "4", "5", "6", "7"]),
  weeklyReviewTime: timeField,
});

export type ProfileSettingsInput = z.infer<typeof profileSettingsSchema>;

export const EMPTY_PROFILE_SETTINGS: ProfileSettingsInput = {
  fullName: "",
  timezone: "Africa/Lagos",
  focusAreas: [],
  dailyPlanningTime: "",
  weeklyReviewDay: "",
  weeklyReviewTime: "",
};
