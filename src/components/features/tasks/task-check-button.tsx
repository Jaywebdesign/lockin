"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { toggleTaskAction } from "@/actions/tasks";
import { cn } from "@/lib/utils";

/**
 * Round checkbox that completes or reopens a task with an optimistic tick.
 * The Server Action revalidates the app and `router.refresh()` pulls the new
 * server payload so derived progress updates everywhere.
 *
 * Optimistic state is kept alongside the server prop's base value and
 * adjusted during render when the prop changes (no syncing effect needed).
 */
export function TaskCheckButton({
  taskId,
  completed,
  title,
  size = "md",
  className,
}: {
  taskId: string;
  completed: boolean;
  title?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const router = useRouter();
  const [local, setLocal] = useState({ base: completed, done: completed });
  const [pending, startTransition] = useTransition();

  if (local.base !== completed) {
    setLocal({ base: completed, done: completed });
  }
  const done = local.done;

  function toggle() {
    const next = !done;
    setLocal({ base: local.base, done: next });
    startTransition(async () => {
      const result = await toggleTaskAction({ id: taskId, completed: next });
      if (result.status === "error") {
        setLocal({ base: completed, done: completed });
        toast.error(result.message ?? "Couldn't update that task. Please try again.");
        return;
      }
      router.refresh();
    });
  }

  const dimensions = size === "sm" ? "size-5" : size === "lg" ? "size-7" : "size-6";
  const iconSize = size === "sm" ? "size-3" : size === "lg" ? "size-4" : "size-3.5";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={done}
      aria-label={
        title
          ? done
            ? `Reopen “${title}”`
            : `Complete “${title}”`
          : done
            ? "Reopen task"
            : "Complete task"
      }
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border-2 transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60",
        dimensions,
        done
          ? "border-primary bg-primary text-primary-foreground shadow-[0_6px_14px_-8px_color-mix(in_oklab,var(--primary)_80%,transparent)]"
          : "border-muted-foreground/30 bg-card/60 text-transparent hover:border-primary/70",
        className,
      )}
    >
      {pending ? (
        <LoaderCircle
          className={cn(
            "animate-spin",
            iconSize,
            done ? "text-primary-foreground" : "text-muted-foreground",
          )}
        />
      ) : (
        <Check className={iconSize} strokeWidth={3} />
      )}
    </button>
  );
}
