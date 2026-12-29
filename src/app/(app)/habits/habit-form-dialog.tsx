"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { BellRing, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { createHabitAction, updateHabitAction } from "@/actions/habits";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/lib/actions";
import { WEEKDAY_LABELS, WEEKDAY_ORDER } from "@/lib/calculations/habits";
import { applyServerFieldErrors } from "@/lib/forms";
import { cn } from "@/lib/utils";
import {
  EMPTY_HABIT_FORM,
  habitFieldsSchema,
  habitToFormValues,
  type HabitFormValues,
} from "@/lib/validations/goals";
import type { Habit } from "@/types/domain";

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];

/** Create or edit a habit: daily or selected weekdays, with an optional reminder. */
export function HabitFormDialog({
  open,
  onOpenChange,
  habit,
  today,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habit: Habit | null;
  today: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({ status: "idle" });
  const [saving, startSaving] = useTransition();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm<HabitFormValues>({
    resolver: zodResolver(habitFieldsSchema),
    mode: "onTouched",
    defaultValues: { ...EMPTY_HABIT_FORM, startDate: today },
  });

  useEffect(() => {
    if (!open) return;
    setState({ status: "idle" });
    reset(
      habit
        ? habitToFormValues(habit)
        : { ...EMPTY_HABIT_FORM, startDate: today },
    );
  }, [open, habit, today, reset]);

  const frequency = watch("frequency");
  const targetDays = watch("targetDays");

  function chooseFrequency(next: "daily" | "weekly") {
    setValue("frequency", next, { shouldDirty: true, shouldValidate: true });
    if (next === "daily") {
      setValue("targetDays", ALL_DAYS, { shouldDirty: true });
    } else if (!targetDays || targetDays.length === 0) {
      setValue("targetDays", ALL_DAYS, { shouldDirty: true, shouldValidate: true });
    }
  }

  function toggleDay(day: number) {
    if (frequency === "daily") return;
    const next = targetDays.includes(day)
      ? targetDays.filter((value) => value !== day)
      : [...targetDays, day].sort((a, b) => a - b);
    setValue("targetDays", next, { shouldDirty: true, shouldValidate: true });
  }

  const onSubmit = handleSubmit((values) => {
    setState({ status: "idle" });
    const payload: HabitFormValues = {
      ...values,
      targetDays: values.frequency === "daily" ? ALL_DAYS : values.targetDays,
    };
    startSaving(async () => {
      const result = habit
        ? await updateHabitAction({ ...payload, id: habit.id })
        : await createHabitAction(payload);
      if (result.status === "error") {
        setState(result);
        applyServerFieldErrors(setError, result.fieldErrors);
        return;
      }
      onOpenChange(false);
      router.refresh();
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl border-0 bg-card p-6 ring-1 ring-border/70 sm:max-w-lg">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="text-lg font-semibold tracking-tight">
            {habit ? "Edit habit" : "New habit"}
          </DialogTitle>
          <DialogDescription>
            {habit
              ? "Adjust the schedule or details. Your check-in history stays."
              : "Make it small enough to do on a tired day. Consistency beats intensity."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {state.status === "error" ? (
            <FormMessage status="error" message={state.message} />
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="habit-title">Name</Label>
            <Input
              id="habit-title"
              placeholder="e.g. Read 10 pages"
              className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
              aria-invalid={Boolean(errors.title)}
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-sm text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="habit-description">
              Notes <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="habit-description"
              rows={2}
              placeholder="A cue or a tiny version for busy days."
              className="min-h-16 rounded-xl bg-card/80 px-3.5 py-2.5 text-base md:text-base"
              aria-invalid={Boolean(errors.description)}
              {...register("description")}
            />
            {errors.description ? (
              <p className="text-sm text-destructive">{errors.description.message}</p>
            ) : null}
          </div>

          <div className="space-y-3">
            <Label>Repeat</Label>
            <div className="grid grid-cols-2 gap-1.5 rounded-full bg-muted/70 p-1">
              {(
                [
                  { value: "daily", label: "Every day" },
                  { value: "weekly", label: "Specific days" },
                ] as const
              ).map((option) => {
                const active = frequency === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => chooseFrequency(option.value)}
                    className={cn(
                      "h-9 rounded-full text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      active
                        ? "bg-card text-foreground shadow-sm ring-1 ring-border/70"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-1.5" role="group" aria-label="Days of the week">
              {WEEKDAY_ORDER.map((day) => {
                const selected =
                  frequency === "daily" || targetDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selected}
                    aria-label={WEEKDAY_LABELS[day]}
                    disabled={frequency === "daily"}
                    onClick={() => toggleDay(day)}
                    className={cn(
                      "flex size-10 items-center justify-center rounded-full text-xs font-semibold transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default",
                      selected
                        ? "bg-primary text-primary-foreground shadow-[0_8px_18px_-10px_color-mix(in_oklab,var(--primary)_80%,transparent)]"
                        : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {WEEKDAY_LABELS[day].slice(0, 1)}
                  </button>
                );
              })}
            </div>
            {errors.targetDays ? (
              <p className="text-sm text-destructive">{errors.targetDays.message}</p>
            ) : (
              <p className="text-xs leading-relaxed text-muted-foreground">
                {frequency === "daily"
                  ? "A daily habit counts every day from the start date."
                  : "Only selected weekdays count toward consistency and streaks."}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="habit-start">Start date</Label>
              <Input
                id="habit-start"
                type="date"
                className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
                aria-invalid={Boolean(errors.startDate)}
                {...register("startDate")}
              />
              {errors.startDate ? (
                <p className="text-sm text-destructive">{errors.startDate.message}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="habit-reminder" className="gap-1.5">
                <BellRing className="size-3.5 text-primary" />
                Reminder time{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="habit-reminder"
                type="time"
                className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
                aria-invalid={Boolean(errors.reminderTime)}
                {...register("reminderTime")}
              />
              {errors.reminderTime ? (
                <p className="text-sm text-destructive">{errors.reminderTime.message}</p>
              ) : null}
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Reminders are in-app only. If you haven&apos;t checked in by this time on a
            scheduled day, a gentle nudge appears in your bell.
          </p>

          <DialogFooter className="-mx-6 -mb-6 mt-2 flex-col-reverse gap-2 rounded-b-3xl border-t border-border/60 bg-muted/40 px-6 py-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              disabled={saving}
              onClick={() => onOpenChange(false)}
              className="h-10 rounded-full"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="h-10 rounded-full px-5">
              {saving ? <LoaderCircle className="size-4 animate-spin" /> : null}
              {saving ? "Saving…" : habit ? "Save changes" : "Create habit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
