"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save, X } from "lucide-react";
import { useForm } from "react-hook-form";

import { updateGoalAction } from "@/actions/goals";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/lib/actions";
import { applyServerFieldErrors } from "@/lib/forms";
import {
  goalFieldsSchema,
  goalToFormValues,
  type GoalFormValues,
} from "@/lib/validations/goals";

/** Inline edit form for a goal's core details (milestones are managed separately). */
export function GoalEditForm({
  goal,
  onDone,
}: {
  goal: {
    id: string;
    title: string;
    description: string | null;
    start_date: string;
    target_date: string;
  };
  onDone: () => void;
}) {
  const [state, setState] = useState<ActionState>({ status: "idle" });

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<GoalFormValues>({
    resolver: zodResolver(goalFieldsSchema),
    mode: "onTouched",
    defaultValues: goalToFormValues(goal),
  });

  const onSubmit = handleSubmit(async (values) => {
    setState({ status: "idle" });
    const result = await updateGoalAction({ ...values, id: goal.id });
    if (result?.status === "error") {
      setState(result);
      applyServerFieldErrors(setError, result.fieldErrors);
      return;
    }
    onDone();
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-4 rounded-2xl bg-card/70 p-4 ring-1 ring-border/60 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-foreground">Edit goal details</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDone}
          className="h-8 rounded-full px-3 text-xs text-muted-foreground"
        >
          <X className="size-3.5" />
          Close
        </Button>
      </div>

      {state.status === "error" ? (
        <FormMessage status="error" message={state.message} />
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="goal-edit-title">Title</Label>
        <Input
          id="goal-edit-title"
          className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
          aria-invalid={Boolean(errors.title)}
          {...register("title")}
        />
        {errors.title ? (
          <p className="text-sm text-destructive">{errors.title.message}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="goal-edit-description">
          Description <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id="goal-edit-description"
          rows={3}
          className="min-h-20 rounded-xl bg-card/80 px-3.5 py-3 text-base md:text-base"
          aria-invalid={Boolean(errors.description)}
          {...register("description")}
        />
        {errors.description ? (
          <p className="text-sm text-destructive">{errors.description.message}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="goal-edit-start">Start date</Label>
          <Input
            id="goal-edit-start"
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
          <Label htmlFor="goal-edit-target">Target date</Label>
          <Input
            id="goal-edit-target"
            type="date"
            className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
            aria-invalid={Boolean(errors.targetDate)}
            {...register("targetDate")}
          />
          {errors.targetDate ? (
            <p className="text-sm text-destructive">{errors.targetDate.message}</p>
          ) : null}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          disabled={isSubmitting}
          onClick={onDone}
          className="h-10 rounded-full"
        >
          Cancel
        </Button>
        <SubmitButton
          pending={isSubmitting}
          pendingText="Saving…"
          className="h-10 px-5"
        >
          <Save className="size-4" />
          Save changes
        </SubmitButton>
      </div>
    </form>
  );
}
