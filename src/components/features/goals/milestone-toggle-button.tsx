"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { setMilestoneStatusAction } from "@/actions/milestones";
import { cn } from "@/lib/utils";

/**
 * Round checkbox that marks a milestone completed or back to pending.
 * Optimistic state is adjusted during render when the server prop changes.
 */
export function MilestoneToggleButton({
  milestoneId,
  completed,
  title,
  className,
}: {
  milestoneId: string;
  completed: boolean;
  title: string;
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
      const result = await setMilestoneStatusAction({
        id: milestoneId,
        status: next ? "completed" : "pending",
      });
      if (result.status === "error") {
        setLocal({ base: completed, done: completed });
        toast.error(result.message ?? "Couldn't update that milestone.");
        return;
      }
      if (next) {
        toast.success(result.message ?? "Milestone completed.");
      }
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={done}
      aria-label={done ? `Reopen milestone “${title}”` : `Complete milestone “${title}”`}
      className={cn(
        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        done
          ? "border-primary bg-primary text-primary-foreground"
          : "border-muted-foreground/30 bg-card/60 text-transparent hover:border-primary/70",
        className,
      )}
    >
      {pending ? (
        <LoaderCircle
          className={cn(
            "size-3.5 animate-spin",
            done ? "text-primary-foreground" : "text-muted-foreground",
          )}
        />
      ) : (
        <Check className="size-3.5" strokeWidth={3} />
      )}
    </button>
  );
}
