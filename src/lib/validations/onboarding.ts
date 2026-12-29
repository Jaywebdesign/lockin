import { z } from "zod";
import { isValidTimezone } from "@/lib/dates/timezone";

export const FOCUS_AREAS = [
  { id: "career", label: "Career" },
  { id: "learning", label: "Learning" },
  { id: "health", label: "Health & fitness" },
  { id: "finance", label: "Finance" },
  { id: "business", label: "Business" },
  { id: "creativity", label: "Creativity" },
  { id: "relationships", label: "Relationships" },
  { id: "personal-growth", label: "Personal growth" },
] as const;

export type FocusAreaId = (typeof FOCUS_AREAS)[number]["id"];

export const FOCUS_AREA_IDS = FOCUS_AREAS.map((area) => area.id) as [
  FocusAreaId,
  ...FocusAreaId[],
];

export function isFocusAreaId(value: unknown): value is FocusAreaId {
  return typeof value === "string" && (FOCUS_AREA_IDS as readonly string[]).includes(value);
}

/** 24-hour HH:MM (as produced by <input type="time">) or empty. */
const timeField = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:MM format")
  .or(z.literal(""));

export const WEEKDAYS = [
  { value: "1", label: "Monday" },
  { value: "2", label: "Tuesday" },
  { value: "3", label: "Wednesday" },
  { value: "4", label: "Thursday" },
  { value: "5", label: "Friday" },
  { value: "6", label: "Saturday" },
  { value: "7", label: "Sunday" },
] as const;

export const onboardingSchema = z.object({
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
  focusAreas: z.array(z.enum(FOCUS_AREA_IDS)).max(FOCUS_AREAS.length),
  dailyPlanningTime: timeField,
  weeklyReviewDay: z.enum(["", "1", "2", "3", "4", "5", "6", "7"]),
  weeklyReviewTime: timeField,
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
