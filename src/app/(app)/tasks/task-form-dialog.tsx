"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { BellRing, LoaderCircle } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import { createTaskAction, updateTaskAction } from "@/actions/tasks";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/lib/actions";
import { utcToLocalDateTimeInput } from "@/lib/dates/calendar";
import { applyServerFieldErrors } from "@/lib/forms";
import {
  EMPTY_TASK_FORM,
  taskCreateSchema,
  type TaskFormValues,
} from "@/lib/validations/goals";
import type { GoalOption, TaskView } from "@/types/domain";

const NONE = "none";

function taskToFormValues(task: TaskView, timeZone: string): TaskFormValues {
  return {
    title: task.title,
    description: task.description ?? "",
    dueDate: task.due_date ?? "",
    dueTime: task.due_time ? task.due_time.slice(0, 5) : "",
    priority: task.priority,
    goalId: task.goal_id ?? "",
    milestoneId: task.milestone_id ?? "",
    reminderAt: task.reminder_at ? utcToLocalDateTimeInput(task.reminder_at, timeZone) : "",
  };
}

/** Dialog form for creating or editing a task linked to optional goal/milestone. */
export function TaskFormDialog({
  open,
  onOpenChange,
  task,
  goalOptions,
  timeZone,
  today,
  defaultGoalId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: TaskView | null;
  goalOptions: GoalOption[];
  timeZone: string;
  today: string;
  defaultGoalId?: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({ status: "idle" });
  const [saving, startSaving] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskCreateSchema),
    mode: "onTouched",
    defaultValues: { ...EMPTY_TASK_FORM, dueDate: today },
  });

  const goalOptionsRef = useRef(goalOptions);
  goalOptionsRef.current = goalOptions;

  // Reset only when the dialog opens (or switches task) — not when the page
  // background-refreshes its data while the user is typing.
  useEffect(() => {
    if (!open) return;
    setState({ status: "idle" });
    if (task) {
      reset(taskToFormValues(task, timeZone));
      return;
    }
    const options = goalOptionsRef.current;
    const goalExists =
      Boolean(defaultGoalId) && options.some((goal) => goal.id === defaultGoalId);
    reset({
      ...EMPTY_TASK_FORM,
      dueDate: today,
      goalId: goalExists && defaultGoalId ? defaultGoalId : "",
    });
  }, [open, task, timeZone, today, defaultGoalId, reset]);

  const selectedGoalId = watch("goalId");
  const selectedGoal = goalOptions.find((goal) => goal.id === selectedGoalId);

  const onSubmit = handleSubmit((values) => {
    setState({ status: "idle" });
    startSaving(async () => {
      const result = task
        ? await updateTaskAction({ ...values, id: task.id })
        : await createTaskAction(values);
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
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl border-0 bg-card p-6 ring-1 ring-border/70 sm:max-w-xl">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="text-lg font-semibold tracking-tight">
            {task ? "Edit task" : "Add a task"}
          </DialogTitle>
          <DialogDescription>
            {task
              ? "Update the details or link it to a different goal."
              : "Small, specific, and finishable. Link it to a goal if it moves one forward."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {state.status === "error" ? (
            <FormMessage status="error" message={state.message} />
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              placeholder="e.g. Draft the first milestone outline"
              className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
              aria-invalid={Boolean(errors.title)}
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-sm text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-description">
              Notes <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="task-description"
              rows={2}
              placeholder="Any detail worth remembering when you pick this up."
              className="min-h-16 rounded-xl bg-card/80 px-3.5 py-2.5 text-base md:text-base"
              aria-invalid={Boolean(errors.description)}
              {...register("description")}
            />
            {errors.description ? (
              <p className="text-sm text-destructive">{errors.description.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="task-due-date">Due date</Label>
              <Input
                id="task-due-date"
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
              <Label htmlFor="task-due-time">
                Time <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="task-due-time"
                type="time"
                className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
                aria-invalid={Boolean(errors.dueTime)}
                {...register("dueTime")}
              />
              {errors.dueTime ? (
                <p className="text-sm text-destructive">{errors.dueTime.message}</p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="task-priority">Priority</Label>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="task-priority"
                      className="h-11! w-full rounded-xl bg-card/80 px-3.5"
                    >
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl">
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-reminder" className="gap-1.5">
                <BellRing className="size-3.5 text-primary" />
                In-app reminder
              </Label>
              <Input
                id="task-reminder"
                type="datetime-local"
                className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
                aria-invalid={Boolean(errors.reminderAt)}
                {...register("reminderAt")}
              />
              {errors.reminderAt ? (
                <p className="text-sm text-destructive">{errors.reminderAt.message}</p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="task-goal">
                Goal <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Controller
                control={control}
                name="goalId"
                render={({ field }) => (
                  <Select
                    value={field.value || NONE}
                    onValueChange={(next) => {
                      field.onChange(next === NONE ? "" : next);
                      setValue("milestoneId", "", { shouldDirty: true });
                    }}
                  >
                    <SelectTrigger
                      id="task-goal"
                      className="h-11! w-full rounded-xl bg-card/80 px-3.5"
                    >
                      <SelectValue placeholder="No goal" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl">
                      <SelectItem value={NONE}>No goal</SelectItem>
                      {goalOptions.map((goal) => (
                        <SelectItem key={goal.id} value={goal.id}>
                          {goal.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.goalId ? (
                <p className="text-sm text-destructive">{errors.goalId.message}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-milestone">
                Milestone <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Controller
                control={control}
                name="milestoneId"
                render={({ field }) => (
                  <Select
                    value={field.value || NONE}
                    onValueChange={(next) => field.onChange(next === NONE ? "" : next)}
                    disabled={!selectedGoal || selectedGoal.milestones.length === 0}
                  >
                    <SelectTrigger
                      id="task-milestone"
                      className="h-11! w-full rounded-xl bg-card/80 px-3.5"
                    >
                      <SelectValue
                        placeholder={
                          selectedGoal
                            ? selectedGoal.milestones.length === 0
                              ? "No milestones on this goal"
                              : "No milestone"
                            : "Pick a goal first"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl">
                      <SelectItem value={NONE}>No milestone</SelectItem>
                      {(selectedGoal?.milestones ?? []).map((milestone) => (
                        <SelectItem key={milestone.id} value={milestone.id}>
                          {milestone.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.milestoneId ? (
                <p className="text-sm text-destructive">{errors.milestoneId.message}</p>
              ) : null}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Reminders are in-app only — they appear in your bell and on the Today page once the
            time arrives.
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
              {saving ? "Saving…" : task ? "Save changes" : "Add task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
