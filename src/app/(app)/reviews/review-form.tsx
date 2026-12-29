"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Save } from "lucide-react";
import { useForm } from "react-hook-form";

import { saveReviewAction } from "@/actions/reviews";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/lib/actions";
import { applyServerFieldErrors } from "@/lib/forms";
import {
  reviewFieldsSchema,
  type ReviewFormValues,
} from "@/lib/validations/goals";

const PROMPTS: {
  name: keyof ReviewFormValues;
  label: string;
  hint: string;
  placeholder: string;
}[] = [
  {
    name: "accomplishments",
    label: "What went well?",
    hint: "Wins, progress, and moments you showed up — however small.",
    placeholder: "e.g. Finished the first milestone and kept my reading habit alive all week.",
  },
  {
    name: "challenges",
    label: "What felt hard?",
    hint: "Friction, distractions, or things that didn't go to plan.",
    placeholder: "e.g. Late nights threw off my mornings. I kept pushing deep work past 9pm.",
  },
  {
    name: "improvements",
    label: "What will you try next week?",
    hint: "One or two gentle adjustments — not a whole new you.",
    placeholder: "e.g. Plan tomorrow's top task before shutting the laptop. Move deep work to mornings.",
  },
];

/**
 * Reflection form for one week. Remounted per week (keyed by weekStart) so
 * switching weeks always loads that week's saved entries.
 */
export function ReviewForm({
  weekStart,
  weekLabel,
  defaultValues,
  hasReview,
  updatedAt,
}: {
  weekStart: string;
  weekLabel: string;
  defaultValues: ReviewFormValues;
  hasReview: boolean;
  updatedAt: string | null;
}) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({ status: "idle" });

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewFieldsSchema),
    mode: "onTouched",
    defaultValues,
  });

  const onSubmit = handleSubmit(async (values) => {
    setState({ status: "idle" });
    const result = await saveReviewAction({ ...values, weekStart });
    if (result.status === "error") {
      setState(result);
      applyServerFieldErrors(setError, result.fieldErrors);
      return;
    }
    setState({ status: "success", message: result.message });
    router.refresh();
  });

  const values = watch();

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {state.status === "error" ? (
        <FormMessage status="error" message={state.message} />
      ) : null}
      {state.status === "success" && !isDirty ? (
        <FormMessage status="success" message={state.message} />
      ) : null}

      {PROMPTS.map((prompt) => {
        const length = (values[prompt.name] ?? "").length;
        return (
          <div key={prompt.name} className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <Label htmlFor={`review-${prompt.name}`} className="text-sm font-medium">
                {prompt.label}
              </Label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {length} / 4,000
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">{prompt.hint}</p>
            <Textarea
              id={`review-${prompt.name}`}
              rows={3}
              placeholder={prompt.placeholder}
              className="min-h-24 rounded-2xl bg-card/80 px-3.5 py-3 text-base leading-relaxed md:text-[15px]"
              aria-invalid={Boolean(errors[prompt.name])}
              {...register(prompt.name)}
            />
            {errors[prompt.name] ? (
              <p className="text-sm text-destructive">{errors[prompt.name]?.message}</p>
            ) : null}
          </div>
        );
      })}

      <div className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted-foreground">
          {hasReview ? (
            updatedAt ? (
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-primary" />
                Saved for {weekLabel}. Edit anytime.
              </span>
            ) : (
              `Saved for ${weekLabel}.`
            )
          ) : (
            "Nothing saved for this week yet — a few honest lines are enough."
          )}
        </p>
        <SubmitButton
          pending={isSubmitting}
          pendingText="Saving…"
          className="h-11 shrink-0 px-6"
        >
          <Save className="size-4" />
          {hasReview ? "Update review" : "Save review"}
        </SubmitButton>
      </div>
    </form>
  );
}
