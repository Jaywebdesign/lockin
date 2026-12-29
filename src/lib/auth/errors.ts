type AuthErrorLike = {
  message?: string;
  code?: string;
  status?: number;
};

/**
 * Turns Supabase auth errors into friendly, non-revealing messages.
 * Never echoes raw provider errors back to the user.
 */
export function describeAuthError(
  error: AuthErrorLike,
  fallback = "Something went wrong. Please try again.",
): string {
  const message = (error.message ?? "").toLowerCase();
  const code = (error.code ?? "").toLowerCase();

  if (
    error.status === 429 ||
    code.includes("rate_limit") ||
    message.includes("rate limit") ||
    message.includes("too many")
  ) {
    return "Too many attempts. Wait a moment and try again.";
  }

  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return "Incorrect email or password.";
  }

  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return 'Confirm your email first — check your inbox for the confirmation link.';
  }

  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    message.includes("already registered") ||
    message.includes("already been registered") ||
    message.includes("already exists")
  ) {
    return "An account with this email already exists. Try logging in instead.";
  }

  if (
    code === "weak_password" ||
    message.includes("password should be") ||
    message.includes("password is too weak")
  ) {
    return "That password is too weak. Use at least 8 characters.";
  }

  if (
    code === "same_password" ||
    message.includes("should be different from the old password")
  ) {
    return "Choose a password that is different from your current one.";
  }

  if (code === "otp_expired" || message.includes("expired")) {
    return "That link has expired. Request a new one and try again.";
  }

  if (code === "over_request_rate_limit") {
    return "Too many emails requested. Wait a moment and try again.";
  }

  return fallback;
}
