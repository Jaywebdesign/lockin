import Link from "next/link";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

/** Wordmark used across marketing, auth, and app screens. */
export function Logo({
  href = "/",
  className,
  compact = false,
}: {
  href?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label="LockIn home"
      className={cn(
        "inline-flex items-center gap-2 text-xl font-semibold tracking-tight text-foreground",
        className,
      )}
    >
      <span
        aria-hidden
        className="flex size-7 items-center justify-center rounded-[30%] bg-gradient-to-br from-primary to-[color-mix(in_oklab,var(--primary)_50%,var(--chart-4))] text-primary-foreground shadow-[0_8px_18px_-8px_color-mix(in_oklab,var(--primary)_70%,transparent)]"
      >
        <Check className="size-4" strokeWidth={3} />
      </span>
      {compact ? null : (
        <span>
          LockIn<span className="text-primary">.</span>
        </span>
      )}
    </Link>
  );
}
