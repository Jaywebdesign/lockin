"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import {
  createMilestoneAction,
  updateMilestoneAction,
} from "@/actions/milestones";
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
import { applyServerFieldErrors } from "@/lib/forms";
import {
  EMPTY_MILESTONE_FORM,
  milestoneFieldsSchema,
  milestoneToFormValues,
  type MilestoneFormValues,
} from "@/lib/validations/goals";
import type { Milestone } from "@/types/domain";

/**
 * Create or edit a milestone in a dialog. The form body lives in a child that
 * only mounts while the dialog is open, so every open starts from fresh
 * defaults without needing a syncing effect.
 */
export function MilestoneDialog({
  goalId,
  open,
  onOpenChange,
  milestone,
}: {
  goalId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  milestone: Milestone | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl border-0 bg-card p-6 ring-1 ring-border/70 sm:max-w-lg">
        {open ? (
          <MilestoneFormBody
            key={milestone?.id ?? "new"}
            goalId={goalId}
            milestone={milestone}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function MilestoneFormBody({
  goalId,
  milestone,
  onClose,
}: {
  goalId: string;
  milestone: Milestone | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({ status: "idle" });
  const [saving, startSaving] = useTransition();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<MilestoneFormValues>({
    resolver: zodResolver(milestoneFieldsSchema),
    mode: "onTouched",
    defaultValues: milestone ? milestoneToFormValues(milestone) : EMPTY_MILESTONE_FORM,
  });

  const onSubmit = handleSubmit((values) => {
    setState({ status: "idle" });
    startSaving(async () => {
      const result = milestone
        ? await updateMilestoneAction({ ...values, id: milestone.id })
        : await createMilestoneAction({ ...values, goalId });
      if (result.status === "error") {
        setState(result);
        applyServerFieldErrors(setError, result.fieldErrors);
        return;
      }
      onClose();
      router.refresh();
    });
  });

  return (
    <>
      <DialogHeader className="gap-1.5">
        <DialogTitle className="text-lg font-semibold tracking-tight">
          {milestone ? "Edit milestone" : "Add a milestone"}
        </DialogTitle>
        <DialogDescription>
          {milestone
            ? "Tweak the checkpoint. Progress updates automatically."
            : "A checkpoint on the way to your goal. Keep it small enough to reach."}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {state.status === "error" ? (
          <FormMessage status="error" message={state.message} />
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="milestone-title">Title</Label>
          <Input
            id="milestone-title"
            placeholder="e.g. First draft complete"
            className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
            aria-invalid={Boolean(errors.title)}
            {...register("title")}
          />
          {errors.title ? (
            <p className="text-sm text-destructive">{errors.title.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="milestone-due">
            Target date{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="milestone-due"
            type="date"
            className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
            aria-invalid={Boolean(errors.dueDate)}
            {...register("dueDate")}
          />
          {errors.dueDate ? (
            <p className="text-sm text-destructive">{errors.dueDate.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="milestone-description">
            Notes <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id="milestone-description"
            rows={3}
            placeholder="What does done look like for this checkpoint?"
            className="min-h-20 rounded-xl bg-card/80 px-3.5 py-3 text-base md:text-base"
            aria-invalid={Boolean(errors.description)}
            {...register("description")}
          />
          {errors.description ? (
            <p className="text-sm text-destructive">{errors.description.message}</p>
          ) : null}
        </div>

        <DialogFooter className="-mx-6 -mb-6 mt-2 flex-col-reverse gap-2 rounded-b-3xl border-t border-border/60 bg-muted/40 px-6 py-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            disabled={saving}
            onClick={onClose}
            className="h-10 rounded-full"
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving} className="h-10 rounded-full px-5">
            {saving ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {saving ? "Saving…" : milestone ? "Save changes" : "Add milestone"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
