import type { Metadata } from "next";

import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a LockIn account and start turning goals into daily progress.",
};

export default function SignupPage() {
  return <SignupForm />;
}
