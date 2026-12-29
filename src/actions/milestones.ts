"use server";

import { z } from "zod";

import { actionFailure, getActionContext, validationErrors } from "@/lib/action-helpers";
import type { ActionState } from "@/lib/actions";
import { revalidateApp } from "@/lib/revalidate";
import {
  idSchema,
  milestoneCreateSchema,
  milestoneMoveSchema,
  milestoneUpdateSchema,
  type MilestoneFormValues,
} from "@/lib/validations/goals";

const milestoneStatusSchema = z.object({
  id: idSchema,
  status: z.enum(["pending", "in_progress", "completed"]),
});

const deleteSchema = z.object({ id: idSchema });

/** Adds a milestone to the end of a goal's milestone list. */
export async function createMilestoneAction(
  values: MilestoneFormValues & { goalId: string },
): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = milestoneCreateSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase, user } = context;
  const data = parsed.data;

  const { data: goal, error: goalError } = await supabase
    .from("goals")
    .select("id")
    .eq("id", data.goalId)
    .maybeSingle();

  if (goalError) return actionFailure("milestones.create.goal", goalError);
  if (!goal) {
    return { status: "error", fieldErrors: { goalId: ["That goal no longer exists."] } };
  }

  const { data: last, error: positionError } = await supabase
    .from("milestones")
    .select("position")
    .eq("goal_id", data.goalId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (positionError) return actionFailure("milestones.create.position", positionError);

  const position = (typeof last?.position === "number" ? last.position : -1) + 1;

  const { error } = await supabase.from("milestones").insert({
    goal_id: data.goalId,
    user_id: user.id,
    title: data.title,
    description: data.description || null,
    due_date: data.dueDate || null,
    position,
    status: "pending",
  });

  if (error) return actionFailure("milestones.create", error);

  revalidateApp();
  return { status: "success", message: "Milestone added." };
}

/** Edits a milestone's title, description or due date. */
export async function updateMilestoneAction(
  values: MilestoneFormValues & { id: string },
): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = milestoneUpdateSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const data = parsed.data;

  const { error } = await supabase
    .from("milestones")
    .update({
      title: data.title,
      description: data.description || null,
      due_date: data.dueDate || null,
    })
    .eq("id", data.id);

  if (error) return actionFailure("milestones.update", error);

  revalidateApp();
  return { status: "success", message: "Milestone updated." };
}

/** Marks a milestone pending, in progress or completed. */
export async function setMilestoneStatusAction(values: {
  id: string;
  status: string;
}): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = milestoneStatusSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase, user } = context;
  const { id, status } = parsed.data;

  const { data: milestone, error: loadError } = await supabase
    .from("milestones")
    .select("id, title, goal_id")
    .eq("id", id)
    .maybeSingle();

  if (loadError) return actionFailure("milestones.status.load", loadError);
  if (!milestone) return { status: "error", message: "That milestone no longer exists." };

  const { error } = await supabase
    .from("milestones")
    .update({
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", id);

  if (error) return actionFailure("milestones.status", error);

  if (status === "completed") {
    const { error: notifyError } = await supabase.from("notifications").insert({
      user_id: user.id,
      title: "Milestone completed",
      message: `You reached “${milestone.title}”. One step closer.`,
      type: "goal",
      status: "sent",
      sent_at: new Date().toISOString(),
      related_goal_id: milestone.goal_id,
    });
    if (notifyError) {
      console.error("[actions:milestones.status] notification failed:", notifyError.message);
    }
  }

  revalidateApp();
  return {
    status: "success",
    message: status === "completed" ? "Milestone completed. Nicely done." : "Milestone updated.",
  };
}

/** Moves a milestone one place up or down within its goal. */
export async function moveMilestoneAction(values: {
  id: string;
  direction: string;
}): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = milestoneMoveSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const { id, direction } = parsed.data;

  const { data: milestone, error: loadError } = await supabase
    .from("milestones")
    .select("id, goal_id, position")
    .eq("id", id)
    .maybeSingle();

  if (loadError) return actionFailure("milestones.move.load", loadError);
  if (!milestone) return { status: "error", message: "That milestone no longer exists." };

  const { data: siblings, error: siblingsError } = await supabase
    .from("milestones")
    .select("id, position")
    .eq("goal_id", milestone.goal_id)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (siblingsError) return actionFailure("milestones.move.list", siblingsError);

  const list = (siblings ?? []) as { id: string; position: number }[];
  const index = list.findIndex((item) => item.id === id);
  const targetIndex = direction === "up" ? index - 1 : index + 1;

  if (index === -1 || targetIndex < 0 || targetIndex >= list.length) {
    return { status: "success" };
  }

  const current = list[index];
  const swap = list[targetIndex];

  // Normalise positions to 0..n-1 first so swapping always works cleanly.
  const updates = list.map((item, order) => {
    let nextPosition = order;
    if (item.id === current.id) nextPosition = targetIndex;
    if (item.id === swap.id) nextPosition = index;
    return supabase.from("milestones").update({ position: nextPosition }).eq("id", item.id);
  });

  const results = await Promise.all(updates);
  const failed = results.find((result) => result.error);
  if (failed?.error) return actionFailure("milestones.move.update", failed.error);

  revalidateApp();
  return { status: "success" };
}

/** Deletes a milestone. Tasks linked to it stay, with the link cleared. */
export async function deleteMilestoneAction(values: { id: string }): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = deleteSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const { error } = await supabase.from("milestones").delete().eq("id", parsed.data.id);
  if (error) return actionFailure("milestones.delete", error);

  revalidateApp();
  return { status: "success", message: "Milestone removed. Linked tasks are kept." };
}
