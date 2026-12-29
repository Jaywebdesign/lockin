"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import type { ActionState } from "@/lib/actions";
import { describeAuthError } from "@/lib/auth/errors";
import { safeNextPath } from "@/lib/auth/redirect";
import { getBaseUrl } from "@/lib/site-url";
import {
  isSupabaseConfigured,
  SUPABASE_SETUP_MESSAGE,
} from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  type ChangePasswordInput,
  type ForgotPasswordInput,
  type ResetPasswordInput,
  type SignInInput,
  type SignUpInput,
} from "@/lib/validations/auth";

function configError(): ActionState | null {
  return isSupabaseConfigured()
    ? null
    : { status: "error", message: SUPABASE_SETUP_MESSAGE };
}

function validationErrors(error: z.ZodError): Record<string, string[] | undefined> {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

/** Sign in with email + password, then redirect to the requested internal page. */
export async function signInAction(
  values: SignInInput & { next?: string },
): Promise<ActionState> {
  const missingConfig = configError();
  if (missingConfig) return missingConfig;

  const parsed = signInSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { status: "error", message: describeAuthError(error) };
  }

  redirect(safeNextPath(values.next));
}

/**
 * Create an account. If email confirmation is enabled in Supabase the user is
 * asked to check their inbox; otherwise they go straight to onboarding.
 */
export async function signUpAction(values: SignUpInput): Promise<ActionState> {
  const missingConfig = configError();
  if (missingConfig) return missingConfig;

  const parsed = signUpSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const supabase = await createClient();
  const baseUrl = await getBaseUrl();

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${baseUrl}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    return { status: "error", message: describeAuthError(error) };
  }

  if (!data.session) {
    return {
      status: "success",
      message:
        "Almost there — check your inbox for a confirmation link, then log in to finish setting up.",
    };
  }

  redirect("/onboarding");
}

/** Send a password reset email. The response is intentionally generic. */
export async function requestPasswordResetAction(
  values: ForgotPasswordInput,
): Promise<ActionState> {
  const missingConfig = configError();
  if (missingConfig) return missingConfig;

  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const supabase = await createClient();
  const baseUrl = await getBaseUrl();

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${baseUrl}/auth/callback?next=/reset-password`,
  });

  if (error) {
    console.error("[auth] password reset request failed:", error.code ?? error.message);
    if (error.status === 429) {
      return { status: "error", message: describeAuthError(error) };
    }
  }

  return {
    status: "success",
    message:
      "If an account exists for that email, we've sent a link to reset your password. Check your inbox and spam folder.",
  };
}

/** Set a new password for the currently authenticated (recovery) session. */
export async function updatePasswordAction(values: ResetPasswordInput): Promise<ActionState> {
  const missingConfig = configError();
  if (missingConfig) return missingConfig;

  const parsed = resetPasswordSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      status: "error",
      message: "Your reset link has expired. Request a new one and try again.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });

  if (error) {
    return { status: "error", message: describeAuthError(error) };
  }

  redirect("/dashboard?notice=password-updated");
}

/**
 * Change the password from Settings. The current password is re-verified
 * before setting the new one.
 */
export async function changePasswordAction(values: ChangePasswordInput): Promise<ActionState> {
  const missingConfig = configError();
  if (missingConfig) return missingConfig;

  const parsed = changePasswordSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: validationErrors(parsed.error) };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { status: "error", message: "Your session has expired. Log in again." };
  }

  // Re-authenticate to confirm the current password before changing it.
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });

  if (verifyError) {
    if (verifyError.status === 429) {
      return { status: "error", message: describeAuthError(verifyError) };
    }
    return {
      status: "error",
      fieldErrors: { currentPassword: ["Current password is incorrect"] },
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { status: "error", message: describeAuthError(error) };
  }

  return { status: "success", message: "Password updated. Use your new password next time you log in." };
}

/** Sign out and return to the login page. */
export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
