"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { toggleHabitCheckInAction } from "@/actions/habits";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Habit check-in control.
 * - `icon`: compact round toggle for the dashboard list.
 * - `full`: pill button used on the habits board.
 *
 * Optimistic state is adjusted during render when the server prop changes.
 */
export function HabitCheckButton({
  habitId,
  checked,
  title,
  disabled = false,
  variant = "icon",
  className,
}: {
  habitId: string;
  checked: boolean;
  title?: string;
  disabled?: boolean;
  variant?: "icon" | "full";
  className?: string;
}) {
  const router = useRouter();
  const [local, setLocal] = useState({ base: checked, done: checked });
  const [pending, startTransition] = useTransition();

  if (local.base !== checked) {
    setLocal({ base: checked, done: checked });
  }
  const done = local.done;

  function toggle() {
    if (disabled) return;
    const next = !done;
    setLocal({ base: local.base, done: next });
    startTransition(async () => {
      const result = await toggleHabitCheckInAction({ habitId });
      if (result.status === "error") {
        setLocal({ base: checked, done: checked });
        toast.error(result.message ?? "Couldn't save that check-in.");
        return;
      }
      router.refresh();
    });
  }

  if (variant === "full") {
    return (
      <Button
        type="button"
        variant={done ? "outline" : "default"}
        disabled={disabled}
        onClick={toggle}
        aria-pressed={done}
        className={cn(
          "h-10 w-full rounded-full px-5 text-sm",
          done &&
            "border-primary/30 bg-primary/8 text-primary hover:bg-primary/12 hover:text-primary",
          className,
        )}
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : done ? (
          <Check className="size-4" strokeWidth={3} />
        ) : (
          <Sparkles className="size-4" />
        )}
        {done ? "Checked in today" : "Check in for today"}
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled}
      aria-pressed={done}
      aria-label={
        title
          ? done
            ? `Undo check-in for “${title}”`
            : `Check in for “${title}”`
          : done
            ? "Undo check-in"
            : "Check in"
      }
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full border-2 transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        done
          ? "border-primary bg-primary text-primary-foreground"
          : "border-muted-foreground/25 bg-card/60 text-muted-foreground hover:border-primary/70 hover:text-primary",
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
        <Check className="size-4" strokeWidth={3} />
      )}
    </button>
  );
}
