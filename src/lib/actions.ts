/** Result shape returned by server actions to forms. */
export type ActionState = {
  status: "idle" | "error" | "success";
  /** Form-level message (banner / alert). */
  message?: string;
  /** Field-level validation messages keyed by form field name. */
  fieldErrors?: Record<string, string[] | undefined>;
};

export const idleActionState: ActionState = { status: "idle" };
