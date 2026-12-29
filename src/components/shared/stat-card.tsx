import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const ACCENTS = {
  primary: "bg-primary/10 text-primary",
  flame:
    "bg-[color-mix(in_oklab,var(--chart-2)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-2)_75%,var(--foreground))]",
  lime: "bg-[color-mix(in_oklab,var(--chart-3)_18%,transparent)] text-[color:color-mix(in_oklab,var(--chart-3)_65%,var(--foreground))]",
  pink: "bg-[color-mix(in_oklab,var(--chart-4)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-4)_75%,var(--foreground))]",
  blue: "bg-[color-mix(in_oklab,var(--chart-5)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-5)_75%,var(--foreground))]",
} as const;

export type StatAccent = keyof typeof ACCENTS;

/** Big-numeral stat card (dashboard, progress, reviews). */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "primary",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  accent?: StatAccent;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "ambient-panel flex items-start justify-between gap-3 rounded-3xl p-4 ring-1 ring-border/70 soft-shadow sm:p-5",
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
        <p className="mt-1.5 text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
          {value}
        </p>
        {hint ? (
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p>
        ) : null}
      </div>
      {Icon ? (
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-2xl",
            ACCENTS[accent],
          )}
        >
          <Icon className="size-[18px]" />
        </span>
      ) : null}
    </div>
  );
}
