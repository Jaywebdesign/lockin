import type { Metadata } from "next";

import { safeNextPath } from "@/lib/auth/redirect";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to LockIn to see your goals, tasks, and habits for today.",
};

type LoginPageProps = {
  searchParams: Promise<{
    next?: string | string[];
    error?: string | string[];
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextParam = Array.isArray(params.next) ? params.next[0] : params.next;
  const errorParam = Array.isArray(params.error) ? params.error[0] : params.error;
  const notice = errorParam ? "That link is invalid or has expired. Please request a new one." : null;

  return <LoginForm next={safeNextPath(nextParam)} notice={notice} />;
}
