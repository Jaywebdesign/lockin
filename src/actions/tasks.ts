"use server";

import { z } from "zod";

import {
  actionFailure,
  getActionContext,
  validationErrors,
  type ActionSuccessContext,
} from "@/lib/action-helpers";
import type { ActionState } from "@/lib/actions";
import { localDateTimeToUtc } from "@/lib/dates/calendar";
import { revalidateApp } from "@/lib/revalidate";
import {
  idSchema,
  taskCreateSchema,
  taskUpdateSchema,
  type TaskFormValues,
} from "@/lib/validations/goals";
import type { TaskPriority } from "@/types/domain";

const taskToggleSchema = z.object({ id: idSchema, completed: z.boolean() });
const deleteSchema = z.object({ id: idSchema });

type TaskPayload = {
  title: string;
  description: string | null;
  due_date: string | null;
  due_time: string | null;
  priority: TaskPriority;
  goal_id: string | null;
  milestone_id: string | null;
  reminder_at: string | null;
};

/**
 * Validates linked goal/milestone ownership with clear field errors and turns
 * form inputs (empty strings, local reminder time) into database values.
 * The database triggers and composite FKs enforce the same rules again.
 */
async function resolveTaskPayload(
  context: ActionSuccessContext,
  data: TaskFormValues,
): Promise<{ ok: true; payload: TaskPayload } | { ok: false; state: ActionState }> {
  const { supabase, profile } = context;
  let goalId = data.goalId || null;
  const milestoneId = data.milestoneId || null;

  if (milestoneId) {
    const { data: milestone, error } = await supabase
      .from("milestones")
      .select("id, goal_id")
      .eq("id", milestoneId)
      .maybeSingle();

    if (error) return { ok: false, state: actionFailure("tasks.link.milestone", error) };
    if (!milestone) {
      return {
        ok: false,
        state: {
          status: "error",
          fieldErrors: { milestoneId: ["Choose one of your milestones."] },
        },
      };
    }
    if (goalId && milestone.goal_id !== goalId) {
      return {
        ok: false,
        state: {
          status: "error",
          fieldErrors: { milestoneId: ["That milestone belongs to a different goal."] },
        },
      };
    }
    goalId = milestone.goal_id;
  }

  if (goalId) {
    const { data: goal, error } = await supabase
      .from("goals")
      .select("id")
      .eq("id", goalId)
      .maybeSingle();

    if (error) return { ok: false, state: actionFailure("tasks.link.goal", error) };
    if (!goal) {
      return {
        ok: false,
        state: { status: "error", fieldErrors: { goalId: ["Choose one of your goals."] } },
      };
    }
  }

  let reminderAt: string | null = null;
  if (data.reminderAt) {
    const [datePart, timePart] = data.reminderAt.split("T");
    reminderAt = localDateTimeToUtc(
      datePart,
      timePart,
      profile.timezone || "Africa/Lagos",
    ).toISOString();
  }

  return {
    ok: true,
    payload: {
      title: data.title,
      description: data.description || null,
      due_date: data.dueDate || null,
      due_time: data.dueDate && data.dueTime ? `${data.dueTime}:00` : null,
      priority: data.priority as TaskPriority,
      goal_id: goalId,
      milestone_id: milestoneId,
      reminder_at: reminderAt,
    },
  };
}

/** Creates a task, optionally linked to one of the user's goals and milestones. */
export async function createTaskAction(values: TaskFormValues): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = taskCreateSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const resolved = await resolveTaskPayload(context, parsed.data);
  if (!resolved.ok) return resolved.state;

  const { supabase, user } = context;
  const { error } = await supabase.from("tasks").insert({
    user_id: user.id,
    ...resolved.payload,
  });

  if (error) return actionFailure("tasks.create", error);

  revalidateApp();
  return { status: "success", message: "Task added." };
}

/** Edits an existing task. */
export async function updateTaskAction(
  values: TaskFormValues & { id: string },
): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = taskUpdateSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const resolved = await resolveTaskPayload(context, parsed.data);
  if (!resolved.ok) return resolved.state;

  const { supabase } = context;
  const { error } = await supabase
    .from("tasks")
    .update(resolved.payload)
    .eq("id", parsed.data.id);

  if (error) return actionFailure("tasks.update", error);

  revalidateApp();
  return { status: "success", message: "Task updated." };
}

/** Marks a task complete or reopens it. */
export async function toggleTaskAction(values: {
  id: string;
  completed: boolean;
}): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = taskToggleSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const { error } = await supabase
    .from("tasks")
    .update({
      status: parsed.data.completed ? "completed" : "pending",
      completed_at: parsed.data.completed ? new Date().toISOString() : null,
    })
    .eq("id", parsed.data.id);

  if (error) return actionFailure("tasks.toggle", error);

  revalidateApp();
  return { status: "success" };
}

/** Permanently deletes a task. */
export async function deleteTaskAction(values: { id: string }): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = deleteSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const { error } = await supabase.from("tasks").delete().eq("id", parsed.data.id);
  if (error) return actionFailure("tasks.delete", error);

  revalidateApp();
  return { status: "success", message: "Task deleted." };
}
