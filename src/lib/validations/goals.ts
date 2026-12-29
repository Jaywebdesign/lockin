import { z } from "zod";

import { isDateOnly } from "@/lib/dates/calendar";

export const dateOnlyField = z
  .string()
  .trim()
  .refine(isDateOnly, "Enter a valid date");

export const optionalDateOnlyField = z
  .string()
  .trim()
  .refine((value) => value === "" || isDateOnly(value), "Enter a valid date");

/** HH:MM as emitted by <input type="time">, or an empty string. */
export const timeInputField = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time")
  .or(z.literal(""));

export const optionalTimeInputField = z
  .string()
  .trim()
  .refine((value) => value === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(value), "Enter a valid time");

/** Converts a Postgres time ("08:30:00") to an input value ("08:30"). */
function toInputTime(value: string | null | undefined): string {
  if (!value) return "";
  return value.slice(0, 5);
}

/** Converts a time input value to a Postgres time value with seconds or null. */
export function timeForDb(value: string): string | null {
  return value ? `${value}:00` : null;
}

const milestoneDraftSchema = z.object({
  title: z.string().trim().min(1, "Milestone title is required").max(120, "Keep it under 120 characters"),
  dueDate: optionalDateOnlyField,
});

export const goalFieldsSchema = z
  .object({
    title: z.string().trim().min(1, "Give your goal a title").max(120, "Keep the title under 120 characters"),
    description: z.string().trim().max(2000, "Description must be 2,000 characters or fewer"),
    startDate: dateOnlyField,
    targetDate: dateOnlyField,
  })
  .refine((values) => values.targetDate >= values.startDate, {
    path: ["targetDate"],
    message: "Target date must be on or after the start date",
  });

export const goalCreateSchema = goalFieldsSchema.safeExtend({
  milestones: z.array(milestoneDraftSchema).max(20, "Add up to 20 milestones at a time"),
});

export const goalUpdateSchema = goalFieldsSchema.safeExtend({
  id: z.uuid("Invalid goal"),
});

export const goalDraftRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  dueDate: z.string(),
});

export const goalCreateFormSchema = goalFieldsSchema.safeExtend({
  milestones: z.array(goalDraftRowSchema).max(20, "Add up to 20 milestones at a time"),
});

export type GoalFormValues = z.input<typeof goalFieldsSchema>;
export type GoalCreateFormValues = z.input<typeof goalCreateFormSchema>;

export const DURATION_PRESETS = [30, 60, 90] as const;

/** Adds days to a YYYY-MM-DD date string without timezone drift. */
export function addDaysToDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** Prefills goal form values from a goal record. */
export function goalToFormValues(goal: {
  title: string;
  description: string | null;
  start_date: string;
  target_date: string;
}): GoalFormValues {
  return {
    title: goal.title,
    description: goal.description ?? "",
    startDate: goal.start_date,
    targetDate: goal.target_date,
  };
}

export const EMPTY_GOAL_FORM: GoalCreateFormValues = {
  title: "",
  description: "",
  startDate: "",
  targetDate: "",
  milestones: [],
};

export const milestoneFieldsSchema = z.object({
  title: z.string().trim().min(1, "Give this milestone a title").max(120, "Keep it under 120 characters"),
  description: z.string().trim().max(2000, "Description must be 2,000 characters or fewer"),
  dueDate: optionalDateOnlyField,
});

export const milestoneCreateSchema = milestoneFieldsSchema.safeExtend({
  goalId: z.uuid("Invalid goal"),
});

export const milestoneUpdateSchema = milestoneFieldsSchema.safeExtend({
  id: z.uuid("Invalid milestone"),
});

export type MilestoneFormValues = z.input<typeof milestoneFieldsSchema>;

export const EMPTY_MILESTONE_FORM: MilestoneFormValues = {
  title: "",
  description: "",
  dueDate: "",
};

export function milestoneToFormValues(milestone: {
  title: string;
  description: string | null;
  due_date: string | null;
}): MilestoneFormValues {
  return {
    title: milestone.title,
    description: milestone.description ?? "",
    dueDate: milestone.due_date ?? "",
  };
}

export const taskFieldsSchema = z
  .object({
    title: z.string().trim().min(1, "What needs to get done?").max(200, "Keep the title under 200 characters"),
    description: z.string().trim().max(4000, "Description must be 4,000 characters or fewer"),
    dueDate: optionalDateOnlyField,
    dueTime: optionalTimeInputField,
    priority: z.enum(["low", "medium", "high"]),
    goalId: z.union([z.literal(""), z.uuid("Invalid goal")]),
    milestoneId: z.union([z.literal(""), z.uuid("Invalid milestone")]),
    reminderAt: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(value),
        "Enter a valid reminder time",
      ),
  })
  .refine((values) => values.dueDate !== "" || values.dueTime === "", {
    path: ["dueTime"],
    message: "Add a due date before setting a time",
  });

export const taskCreateSchema = taskFieldsSchema;
export const taskUpdateSchema = taskFieldsSchema.safeExtend({ id: z.uuid("Invalid task") });

export type TaskFormValues = z.input<typeof taskFieldsSchema>;

export const EMPTY_TASK_FORM: TaskFormValues = {
  title: "",
  description: "",
  dueDate: "",
  dueTime: "",
  priority: "medium",
  goalId: "",
  milestoneId: "",
  reminderAt: "",
};

export const habitFieldsSchema = z
  .object({
    title: z.string().trim().min(1, "Name your habit").max(120, "Keep the name under 120 characters"),
    description: z.string().trim().max(2000, "Description must be 2,000 characters or fewer"),
    frequency: z.enum(["daily", "weekly"]),
    targetDays: z
      .array(z.number().int("Invalid day").min(1).max(7))
      .max(7, "Pick up to seven days")
      .refine((days) => new Set(days).size === days.length, "Each weekday can only be selected once"),
    reminderTime: optionalTimeInputField,
    startDate: dateOnlyField,
  })
  .refine((values) => values.frequency === "daily" || values.targetDays.length >= 1, {
    path: ["targetDays"],
    message: "Pick at least one day for a weekly habit",
  });

export const habitCreateSchema = habitFieldsSchema;
export const habitUpdateSchema = habitFieldsSchema.safeExtend({ id: z.uuid("Invalid habit") });

export type HabitFormValues = z.input<typeof habitFieldsSchema>;

export const EMPTY_HABIT_FORM: HabitFormValues = {
  title: "",
  description: "",
  frequency: "daily",
  targetDays: [1, 2, 3, 4, 5, 6, 7],
  reminderTime: "",
  startDate: "",
};

/** Normalises a habit record to form values. */
export function habitToFormValues(habit: {
  title: string;
  description: string | null;
  frequency: "daily" | "weekly";
  target_days: number[];
  reminder_time: string | null;
  start_date: string;
}): HabitFormValues {
  return {
    title: habit.title,
    description: habit.description ?? "",
    frequency: habit.frequency,
    targetDays: habit.frequency === "weekly" ? [...habit.target_days] : [1, 2, 3, 4, 5, 6, 7],
    reminderTime: toInputTime(habit.reminder_time),
    startDate: habit.start_date,
  };
}

export const reviewFieldsSchema = z.object({
  accomplishments: z.string().trim().max(4000, "Keep it under 4,000 characters"),
  challenges: z.string().trim().max(4000, "Keep it under 4,000 characters"),
  improvements: z.string().trim().max(4000, "Keep it under 4,000 characters"),
});

export const reviewSaveSchema = reviewFieldsSchema.safeExtend({
  weekStart: dateOnlyField,
});

export type ReviewFormValues = z.input<typeof reviewFieldsSchema>;

/** Simple single-field schemas for toggle/select operations. */
export const idSchema = z.uuid("Invalid record");

export const goalStatusActionSchema = z.object({
  id: z.uuid("Invalid goal"),
  action: z.enum(["pause", "resume", "complete", "reopen", "archive", "restore"]),
});

export const milestoneMoveSchema = z.object({
  id: z.uuid("Invalid milestone"),
  direction: z.enum(["up", "down"]),
});

export const habitActiveSchema = z.object({
  id: z.uuid("Invalid habit"),
  isActive: z.boolean(),
});

export const habitCheckInSchema = z.object({
  habitId: z.uuid("Invalid habit"),
});
