"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  CalendarDays,
  GripVertical,
  Plus,
  Trash2,
} from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";

import { createGoalAction } from "@/actions/goals";
import { FormMessage } from "@/components/shared/form-message";
import { MascotNote } from "@/components/shared/mascot";
import { PageHeader } from "@/components/shared/page-header";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/lib/actions";
import { diffDays } from "@/lib/dates/calendar";
import { applyServerFieldErrors } from "@/lib/forms";
import { cn } from "@/lib/utils";
import {
  DURATION_PRESETS,
  EMPTY_GOAL_FORM,
  addDaysToDate,
  goalCreateFormSchema,
  type GoalCreateFormValues,
} from "@/lib/validations/goals";

const CARD =
  "rounded-3xl border-0 ring-1 ring-border/70 ambient-panel soft-shadow [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]";

function newDraftId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function GoalCreateForm({ today }: { today: string }) {
  const [state, setState] = useState<ActionState>({ status: "idle" });
  const [preset, setPreset] = useState<number | "custom">(30);

  const defaultStart = today;
  const defaultTarget = addDaysToDate(today, 30);

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<GoalCreateFormValues>({
    resolver: zodResolver(goalCreateFormSchema),
    mode: "onTouched",
    defaultValues: {
      ...EMPTY_GOAL_FORM,
      startDate: defaultStart,
      targetDate: defaultTarget,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "milestones",
    keyName: "fieldKey",
  });

  const startDate = watch("startDate");
  const targetDate = watch("targetDate");

  const timelineDays =
    startDate && targetDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate) && /^\d{4}-\d{2}-\d{2}$/.test(targetDate)
      ? diffDays(startDate, targetDate)
      : null;

  function applyPreset(days: number) {
    setPreset(days);
    const base = /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : today;
    setValue("targetDate", addDaysToDate(base, days), {
      shouldValidate: true,
      shouldDirty: true,
    });
  }

  const startField = register("startDate");

  const onSubmit = handleSubmit(async (values) => {
    setState({ status: "idle" });
    const result = await createGoalAction(values);
    // On success the Server Action redirects to the new goal page.
    if (result?.status === "error") {
      setState(result);
      applyServerFieldErrors(setError, result.fieldErrors);
    }
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-3 h-8 rounded-full px-3 text-xs text-muted-foreground"
        >
          <Link href="/goals">
            <ArrowLeft className="size-3.5" />
            All goals
          </Link>
        </Button>
      </div>

      <PageHeader
        eyebrow="New goal"
        title="What are you aiming for?"
        description="Be specific about the outcome and give it a realistic target date. You'll add momentum with milestones next."
      />

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {state.status === "error" ? (
          <FormMessage status="error" message={state.message} />
        ) : null}

        <Card className={CARD}>
          <CardHeader className="space-y-1">
            <CardTitle className="text-lg font-semibold tracking-tight">
              The goal
            </CardTitle>
            <CardDescription>Keep it clear enough to picture the finish.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="goal-title">Title</Label>
              <Input
                id="goal-title"
                placeholder="e.g. Launch my portfolio website"
                className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
                aria-invalid={Boolean(errors.title)}
                {...register("title")}
              />
              {errors.title ? (
                <p className="text-sm text-destructive">{errors.title.message}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal-description">
                Description <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id="goal-description"
                rows={3}
                placeholder="Why does this matter? What does done look like?"
                className="min-h-24 rounded-xl bg-card/80 px-3.5 py-3 text-base md:text-base"
                aria-invalid={Boolean(errors.description)}
                {...register("description")}
              />
              {errors.description ? (
                <p className="text-sm text-destructive">{errors.description.message}</p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card className={CARD}>
          <CardHeader className="space-y-1">
            <CardTitle className="text-lg font-semibold tracking-tight">
              Timeline
            </CardTitle>
            <CardDescription>
              Pick a horizon, or set your own target date.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="goal-start">Start date</Label>
                <Input
                  id="goal-start"
                  type="date"
                  className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
                  aria-invalid={Boolean(errors.startDate)}
                  {...startField}
                  onChange={(event) => {
                    startField.onChange(event);
                    if (preset !== "custom") {
                      const nextStart = event.target.value;
                      if (/^\d{4}-\d{2}-\d{2}$/.test(nextStart)) {
                        setValue("targetDate", addDaysToDate(nextStart, preset), {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                      }
                    }
                  }}
                />
                {errors.startDate ? (
                  <p className="text-sm text-destructive">{errors.startDate.message}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="goal-target">Target date</Label>
                <Input
                  id="goal-target"
                  type="date"
                  className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
                  aria-invalid={Boolean(errors.targetDate)}
                  {...register("targetDate", {
                    onChange: () => setPreset("custom"),
                  })}
                />
                {errors.targetDate ? (
                  <p className="text-sm text-destructive">{errors.targetDate.message}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Quick horizons</p>
              <div className="flex flex-wrap items-center gap-2">
                {DURATION_PRESETS.map((days) => {
                  const active = preset === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      aria-pressed={active}
                      onClick={() => applyPreset(days)}
                      className={cn(
                        "inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "bg-card/70 text-muted-foreground ring-1 ring-border/70 hover:bg-muted/70 hover:text-foreground",
                      )}
                    >
                      {days} days
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-pressed={preset === "custom"}
                  onClick={() => setPreset("custom")}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    preset === "custom"
                      ? "bg-primary text-primary-foreground"
                      : "bg-card/70 text-muted-foreground ring-1 ring-border/70 hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  Custom
                </button>
              </div>
              {timelineDays !== null && timelineDays >= 0 ? (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarDays className="size-3.5" />
                  That gives you{" "}
                  <span className="font-medium text-foreground">
                    {timelineDays} {timelineDays === 1 ? "day" : "days"}
                  </span>{" "}
                  to reach it.
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card className={CARD}>
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
            <div className="space-y-1">
              <CardTitle className="text-lg font-semibold tracking-tight">
                Milestones{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </CardTitle>
              <CardDescription>
                Break the goal into checkpoints. You can add more later.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={fields.length >= 20}
              onClick={() =>
                append({ id: newDraftId(), title: "", dueDate: "" })
              }
              className="h-9 shrink-0 rounded-full px-3.5"
            >
              <Plus className="size-3.5" />
              Add milestone
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {fields.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border/80 bg-card/50 px-4 py-5 text-center">
                <p className="text-sm text-muted-foreground">
                  No milestones yet. Add a few checkpoints — or skip this and add them from
                  the goal page.
                </p>
              </div>
            ) : (
              fields.map((field, index) => {
                const rowErrors = errors.milestones?.[index];
                return (
                  <div
                    key={field.fieldKey}
                    className="rounded-2xl bg-card/70 p-3 ring-1 ring-border/60 sm:p-3.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-2.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                        {index + 1}
                      </span>
                      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_10rem]">
                        <div className="space-y-1">
                          <Input
                            aria-label={`Milestone ${index + 1} title`}
                            placeholder="e.g. Sketch the home page layout"
                            className="h-10 rounded-xl bg-card/80 px-3.5 text-base md:text-sm"
                            aria-invalid={Boolean(rowErrors?.title)}
                            {...register(`milestones.${index}.title` as const)}
                          />
                          {rowErrors?.title ? (
                            <p className="text-xs text-destructive">{rowErrors.title.message}</p>
                          ) : null}
                        </div>
                        <div className="space-y-1">
                          <Input
                            type="date"
                            aria-label={`Milestone ${index + 1} due date`}
                            className="h-10 rounded-xl bg-card/80 px-3.5 text-base md:text-sm"
                            aria-invalid={Boolean(rowErrors?.dueDate)}
                            {...register(`milestones.${index}.dueDate` as const)}
                          />
                          {rowErrors?.dueDate ? (
                            <p className="text-xs text-destructive">{rowErrors.dueDate.message}</p>
                          ) : null}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove milestone ${index + 1}`}
                        onClick={() => remove(index)}
                        className="mt-1 rounded-full text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
            {errors.milestones?.message ? (
              <p className="text-sm text-destructive">{errors.milestones.message}</p>
            ) : null}
            {fields.length > 0 ? (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <GripVertical className="size-3.5" />
                Rows without a title are ignored. You can reorder milestones on the goal page.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <MascotNote size="xs" className="hidden sm:flex">
            A goal without a first step is just a wish — milestones fix that.
          </MascotNote>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <Button asChild variant="ghost" className="h-11 rounded-full px-5">
              <Link href="/goals">Cancel</Link>
            </Button>
            <SubmitButton pending={isSubmitting} pendingText="Creating goal…" className="px-6">
              Create goal
            </SubmitButton>
          </div>
        </div>
      </form>
    </div>
  );
}
