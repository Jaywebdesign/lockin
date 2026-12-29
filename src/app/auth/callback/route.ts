import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";

import { safeNextPath } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
];

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null && (OTP_TYPES as string[]).includes(value);
}

/**
 * Auth callback for email links (confirmation, password recovery).
 *
 * Supports both Supabase's default PKCE `?code=...` redirect and the
 * `?token_hash=...&type=...` style used by custom email templates.
 * On success the user is sent to the sanitised `next` path (default /dashboard).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const errorDescription = searchParams.get("error_description");
  const next = safeNextPath(searchParams.get("next"));

  const failure = (message: string) =>
    NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(message)}`, origin),
    );

  if (errorDescription) {
    return failure("That link is invalid or has expired. Please request a new one.");
  }

  const supabase = await createClient();
  let authError: { message: string } | null = null;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    authError = error;
  } else if (tokenHash && isEmailOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    authError = error;
  } else {
    authError = { message: "Missing authentication code" };
  }

  if (authError) {
    console.error("[auth/callback]", authError.message);
    return failure("That link is invalid or has expired. Please request a new one.");
  }

  return NextResponse.redirect(new URL(next, origin));
}
