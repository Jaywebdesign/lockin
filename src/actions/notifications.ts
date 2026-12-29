"use server";

import { z } from "zod";

import { actionFailure, getActionContext, validationErrors } from "@/lib/action-helpers";
import type { ActionState } from "@/lib/actions";
import { idSchema } from "@/lib/validations/goals";

const notificationSchema = z.object({ id: idSchema });

/** Marks a single notification as read. */
export async function markNotificationReadAction(values: {
  id: string;
}): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = notificationSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .is("read_at", null);

  if (error) return actionFailure("notifications.read", error);
  return { status: "success" };
}

/** Marks every unread notification as read. */
export async function markAllNotificationsReadAction(): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const { supabase, user } = context;
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);

  if (error) return actionFailure("notifications.readAll", error);
  return { status: "success", message: "All caught up." };
}

/** Dismisses (deletes) a notification. */
export async function dismissNotificationAction(values: {
  id: string;
}): Promise<ActionState> {
  const context = await getActionContext();
  if (!context.ok) return context.state;

  const parsed = notificationSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const { supabase } = context;
  const { error } = await supabase.from("notifications").delete().eq("id", parsed.data.id);

  if (error) return actionFailure("notifications.dismiss", error);
  return { status: "success" };
}
