import { Flag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { relativeDayLabel } from "@/lib/dates/calendar";
import { cn } from "@/lib/utils";
import type { GoalStatus, MilestoneStatus, TaskPriority, TaskStatus } from "@/types/domain";

const GOAL_STATUS_META: Record<GoalStatus, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-primary/10 text-primary" },
  paused: {
    label: "Paused",
    className:
      "bg-[color-mix(in_oklab,var(--chart-2)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-2)_72%,var(--foreground))]",
  },
  completed: {
    label: "Completed",
    className:
      "bg-[color-mix(in_oklab,var(--chart-3)_20%,transparent)] text-[color:color-mix(in_oklab,var(--chart-3)_58%,var(--foreground))]",
  },
  archived: { label: "Archived", className: "bg-muted text-muted-foreground" },
};

export function GoalStatusBadge({
  status,
  className,
}: {
  status: GoalStatus;
  className?: string;
}) {
  const meta = GOAL_STATUS_META[status];
  return (
    <Badge
      variant="secondary"
      className={cn("h-6 rounded-full px-2.5 text-[11px] font-medium", meta.className, className)}
    >
      {meta.label}
    </Badge>
  );
}

const MILESTONE_STATUS_META: Record<MilestoneStatus, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-muted text-muted-foreground" },
  in_progress: {
    label: "In progress",
    className:
      "bg-[color-mix(in_oklab,var(--chart-5)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-5)_75%,var(--foreground))]",
  },
  completed: {
    label: "Done",
    className:
      "bg-[color-mix(in_oklab,var(--chart-3)_20%,transparent)] text-[color:color-mix(in_oklab,var(--chart-3)_58%,var(--foreground))]",
  },
};

export function MilestoneStatusBadge({
  status,
  className,
}: {
  status: MilestoneStatus;
  className?: string;
}) {
  const meta = MILESTONE_STATUS_META[status];
  return (
    <Badge
      variant="secondary"
      className={cn("h-5 rounded-full px-2 text-[11px] font-medium", meta.className, className)}
    >
      {meta.label}
    </Badge>
  );
}

const PRIORITY_META: Record<TaskPriority, { label: string; className: string }> = {
  high: { label: "High", className: "bg-destructive/10 text-destructive" },
  medium: {
    label: "Medium",
    className:
      "bg-[color-mix(in_oklab,var(--chart-2)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-2)_72%,var(--foreground))]",
  },
  low: { label: "Low", className: "bg-muted text-muted-foreground" },
};

export function PriorityBadge({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  const meta = PRIORITY_META[priority];
  return (
    <Badge
      variant="secondary"
      className={cn("h-5 gap-1 rounded-full px-2 text-[11px] font-medium", meta.className, className)}
    >
      <Flag className="size-2.5!" />
      {meta.label}
    </Badge>
  );
}

/**
 * Due-date pill for tasks: overdue/today/tomorrow get emphasis, everything
 * else falls back to a quiet date label.
 */
export function DueBadge({
  dueDate,
  today,
  status = "pending",
  withTime,
  className,
}: {
  dueDate: string | null;
  today: string;
  status?: TaskStatus;
  withTime?: string | null;
  className?: string;
}) {
  if (!dueDate) return null;

  const pending = status === "pending";
  const overdue = pending && dueDate < today;
  const isToday = pending && dueDate === today;
  const label = relativeDayLabel(dueDate, today);
  const tomorrow = pending && label === "Tomorrow";

  return (
    <Badge
      variant="secondary"
      className={cn(
        "h-5 rounded-full px-2 text-[11px] font-medium",
        overdue && "bg-destructive/10 text-destructive",
        isToday &&
          "bg-[color-mix(in_oklab,var(--chart-5)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-5)_78%,var(--foreground))]",
        tomorrow &&
          "bg-[color-mix(in_oklab,var(--chart-2)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-2)_72%,var(--foreground))]",
        !overdue && !isToday && !tomorrow && "bg-muted text-muted-foreground",
        className,
      )}
    >
      {overdue ? "Overdue · " : ""}
      {label}
      {withTime ? ` · ${withTime.slice(0, 5)}` : ""}
    </Badge>
  );
}
