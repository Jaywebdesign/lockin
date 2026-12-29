import Link from "next/link";

import { FormMessage } from "@/components/shared/form-message";
import { isSupabaseConfigured, SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/config";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10 sm:py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <Link
            href="/"
            className="text-3xl font-semibold tracking-tight text-foreground"
          >
            LockIn<span className="text-primary">.</span>
          </Link>
          <p className="text-sm text-muted-foreground">
            One day at a time. One goal at a time.
          </p>
        </div>

        {!configured ? (
          <FormMessage status="error" message={SUPABASE_SETUP_MESSAGE} className="mb-4" />
        ) : null}

        {children}

        <p className="mt-8 text-center text-xs leading-relaxed text-muted-foreground">
          Your goals, milestones, and notes stay private to your account.
        </p>
      </div>
    </div>
  );
}
