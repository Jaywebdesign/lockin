"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { actionFailure, getActionContext, validationErrors } from "@/lib/action-helpers";
import type { ActionState } from "@/lib/actions";
import { revalidateApp } from "@/lib/revalidate";
import {
  goalCreateFormSchema,
  goalCreateSchema,
  goalStatusActionSchema,
  goalUpdateSchema,
  idSchema,
  type GoalCreateFormValues,
  type GoalFormValues,
} from "@/lib/validations/goals";
import type { GoalStatus } from "@/types/domain";

const deleteGoalSchema = z.object({ id: idSchema });

function cleanMilestones(rows: GoalCreateFormValues["milestones"]) {
  return (rows ?? [])
    .map((row) => ({ title: row.title.trim(), dueDate: row.dueDate.trim() }))
    .filter((row) => row.title.length > 0);
}

/** Creates a goal together with any milestone drafts entered in the form. */
export async function createGoalAction(values: GoalCreateFormValues): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const formParsed = goalCreateFormSchema.safeParse(values);
  if (!formParsed.success) {
    return { status: "error", fieldErrors: validationErrors(formParsed.error) };
  }

  const payload = goalCreateSchema.safeParse({
    title: formParsed.data.title,
    description: formParsed.data.description,
    startDate: formParsed.data.startDate,
    targetDate: formParsed.data.targetDate,
    milestones: cleanMilestones(formParsed.data.milestones),
  });
  if (!payload.success) {
    return { status: "error", fieldErrors: validationErrors(payload.error) };
  }

  const { supabase, user } = context;
  const data = payload.data;

  const { data: goal, error } = await supabase
    .from("goals")
    .insert({
      user_id: user.id,
      title: data.title,
      description: data.description || null,
      start_date: data.startDate,
      target_date: data.targetDate,
    })
    .select("id")
    .single();

  if (error || !goal) {
    return actionFailure("goals.create", error ?? { message: "No goal returned" });
  }

  const milestones = data.milestones;
  if (milestones.length > 0) {
    const rows = milestones.map((milestone, index) => ({
      goal_id: goal.id,
      user_id: user.id,
      title: milestone.title,
      due_date: milestone.dueDate || null,
      position: index,
    }));
    const { error: milestoneError } = await supabase.from("milestones").insert(rows);
    if (milestoneError) {
      console.error("[actions:goals.create] milestones failed:", milestoneError.message);
      revalidateApp();
      redirect(`/goals/${goal.id}?notice=milestones`);
    }
  }

  revalidateApp();
  redirect(`/goals/${goal.id}`);
}

/** Updates a goal's title, description and dates. Milestones are managed on the goal page. */
export async function updateGoalAction(
  values: GoalFormValues & { id: string },
): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = goalUpdateSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const data = parsed.data;

  const { error } = await supabase
    .from("goals")
    .update({
      title: data.title,
      description: data.description || null,
      start_date: data.startDate,
      target_date: data.targetDate,
    })
    .eq("id", data.id);

  if (error) {
    return actionFailure("goals.update", error);
  }

  revalidateApp();
  redirect(`/goals/${data.id}`);
}

const GOAL_TRANSITIONS: Record<
  string,
  { from: GoalStatus[]; to: GoalStatus; message: string }
> = {
  pause: { from: ["active"], to: "paused", message: "Goal paused. Resume whenever you're ready." },
  resume: { from: ["paused"], to: "active", message: "Goal resumed." },
  complete: { from: ["active", "paused"], to: "completed", message: "Goal completed. Well done!" },
  reopen: { from: ["completed"], to: "active", message: "Goal reopened." },
  archive: {
    from: ["active", "paused", "completed"],
    to: "archived",
    message: "Goal archived.",
  },
  restore: { from: ["archived"], to: "active", message: "Goal restored to active." },
};

/** Pause, resume, complete, reopen, archive, or restore a goal. */
export async function setGoalStatusAction(values: {
  id: string;
  action: string;
}): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = goalStatusActionSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const transition = GOAL_TRANSITIONS[parsed.data.action];
  if (!transition) {
    return { status: "error", message: "That action isn't supported." };
  }

  const { supabase, user } = context;
  const { data: goal, error: loadError } = await supabase
    .from("goals")
    .select("id, title, status")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (loadError) return actionFailure("goals.status.load", loadError);
  if (!goal) return { status: "error", message: "That goal no longer exists." };

  const current = goal.status as GoalStatus;
  if (!transition.from.includes(current)) {
    return {
      status: "error",
      message: "That changed since you last looked — refresh the page and try again.",
    };
  }

  const completedAt =
    transition.to === "completed"
      ? new Date().toISOString()
      : transition.to === "archived" && current === "completed"
        ? undefined
        : null;

  const { error } = await supabase
    .from("goals")
    .update({
      status: transition.to,
      ...(completedAt !== undefined ? { completed_at: completedAt } : {}),
    })
    .eq("id", goal.id);

  if (error) return actionFailure("goals.status", error);

  if (transition.to === "completed") {
    const { error: notifyError } = await supabase.from("notifications").insert({
      user_id: user.id,
      title: "Goal completed",
      message: `You completed “${goal.title}”. Take a moment to appreciate how far you've come.`,
      type: "goal",
      status: "sent",
      sent_at: new Date().toISOString(),
      related_goal_id: goal.id,
    });
    if (notifyError) {
      console.error("[actions:goals.status] notification failed:", notifyError.message);
    }
  }

  revalidateApp();
  return { status: "success", message: transition.message };
}

/** Permanently deletes a goal. Its milestones are removed; tasks are unlinked, not deleted. */
export async function deleteGoalAction(values: { id: string }): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = deleteGoalSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const { error } = await supabase.from("goals").delete().eq("id", parsed.data.id);
  if (error) return actionFailure("goals.delete", error);

  revalidateApp();
  return { status: "success", message: "Goal deleted. Its tasks are still in your list." };
}
