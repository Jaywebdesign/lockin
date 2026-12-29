import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { Mascot } from "@/components/shared/mascot";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Calm empty state paired with the sidekick. Used whenever a list has no rows
 * yet so the screen never feels broken or blank.
 */
export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  actionIcon: ActionIcon,
  secondaryLabel,
  secondaryHref,
  size = "md",
  className,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  actionIcon?: LucideIcon;
  secondaryLabel?: string;
  secondaryHref?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-3xl border border-dashed border-border/80 bg-card/55 text-center backdrop-blur-sm",
        size === "sm" ? "px-5 py-8" : "px-6 py-12 sm:py-16",
        className,
      )}
    >
      <Mascot size={size === "sm" ? "sm" : "md"} />
      <h3
        className={cn(
          "font-semibold tracking-tight text-foreground",
          size === "sm" ? "mt-3 text-base" : "mt-4 text-lg",
        )}
      >
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {actionHref && actionLabel ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Button asChild className="h-10 rounded-full px-5">
            <Link href={actionHref}>
              {ActionIcon ? <ActionIcon className="size-4" /> : null}
              {actionLabel}
            </Link>
          </Button>
          {secondaryHref && secondaryLabel ? (
            <Button asChild variant="ghost" className="h-10 rounded-full px-4 text-muted-foreground">
              <Link href={secondaryHref}>{secondaryLabel}</Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
