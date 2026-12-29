"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { deleteGoalAction, setGoalStatusAction } from "@/actions/goals";
import {
  deleteMilestoneAction,
  moveMilestoneAction,
  setMilestoneStatusAction,
} from "@/actions/milestones";
import { MilestoneToggleButton } from "@/components/features/goals/milestone-toggle-button";
import { TaskCheckButton } from "@/components/features/tasks/task-check-button";
import {
  DueBadge,
  GoalStatusBadge,
  MilestoneStatusBadge,
  PriorityBadge,
} from "@/components/shared/badges";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import type { ActionState } from "@/lib/actions";
import { calculateGoalProgress } from "@/lib/calculations/progress";
import { formatDateLabel, relativeDaysText } from "@/lib/dates/calendar";
import { cn } from "@/lib/utils";
import type { GoalStatus, GoalWithMilestones, Milestone, TaskView } from "@/types/domain";

import { GoalEditForm } from "./goal-edit-form";
import { MilestoneDialog } from "./milestone-dialog";

const CARD =
  "rounded-3xl border-0 ring-1 ring-border/70 ambient-panel soft-shadow [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]";

type StatusAction = "pause" | "resume" | "complete" | "reopen" | "archive" | "restore";

const STATUS_ACTIONS: Record<
  GoalStatus,
  {
    action: StatusAction;
    label: string;
    icon: LucideIcon;
    variant: "default" | "outline" | "ghost";
  }[]
> = {
  active: [
    { action: "complete", label: "Mark complete", icon: CheckCircle2, variant: "default" },
    { action: "pause", label: "Pause", icon: Pause, variant: "outline" },
    { action: "archive", label: "Archive", icon: Archive, variant: "ghost" },
  ],
  paused: [
    { action: "resume", label: "Resume", icon: Play, variant: "default" },
    { action: "complete", label: "Mark complete", icon: CheckCircle2, variant: "outline" },
    { action: "archive", label: "Archive", icon: Archive, variant: "ghost" },
  ],
  completed: [
    { action: "reopen", label: "Reopen", icon: RotateCcw, variant: "outline" },
    { action: "archive", label: "Archive", icon: Archive, variant: "ghost" },
  ],
  archived: [{ action: "restore", label: "Restore", icon: RotateCcw, variant: "default" }],
};

export function GoalDetail({
  goal,
  tasks,
  today,
}: {
  goal: GoalWithMilestones;
  tasks: TaskView[];
  today: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [milestoneDialog, setMilestoneDialog] = useState<{
    open: boolean;
    milestone: Milestone | null;
  }>({ open: false, milestone: null });
  const [deletingMilestone, setDeletingMilestone] = useState<Milestone | null>(null);
  const [deleteGoalOpen, setDeleteGoalOpen] = useState(false);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const progress = calculateGoalProgress(goal, goal.milestones);
  const milestones = goal.milestones;
  const isClosed = goal.status === "completed" || goal.status === "archived";
  const targetPassed = !isClosed && goal.target_date < today;

  function run(key: string, work: () => Promise<ActionState>, after?: () => void) {
    if (pending) return;
    setPendingKey(key);
    startTransition(async () => {
      try {
        const result = await work();
        if (result.status === "error") {
          toast.error(result.message ?? "That didn't work. Please try again.");
          return;
        }
        if (result.message) toast.success(result.message);
        after?.();
        router.refresh();
      } finally {
        setPendingKey(null);
      }
    });
  }

  const completedTasks = tasks.filter((task) => task.status === "completed").length;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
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

      {/* Goal header + progress */}
      <Card className={CARD}>
        <CardContent className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <GoalStatusBadge status={goal.status} />
                <span className="text-xs text-muted-foreground">
                  Started{" "}
                  {formatDateLabel(goal.start_date, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>
              <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
                {goal.title}
              </h1>
              {goal.description ? (
                <p className="max-w-2xl text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                  {goal.description}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground/70 italic">
                  No description yet — add a note about what done looks like.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5" />
                  Target{" "}
                  {formatDateLabel(goal.target_date, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                <span
                  className={cn(
                    "font-medium",
                    targetPassed ? "text-destructive" : "text-foreground/80",
                  )}
                >
                  {goal.status === "completed"
                    ? "Completed"
                    : targetPassed
                      ? `Target date passed ${relativeDaysText(goal.target_date, today)}`
                      : `Due ${relativeDaysText(goal.target_date, today)}`}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {STATUS_ACTIONS[goal.status].map((item) => {
                const Icon = item.icon;
                const key = `status-${item.action}`;
                return (
                  <Button
                    key={item.action}
                    type="button"
                    variant={item.variant}
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      run(key, () => setGoalStatusAction({ id: goal.id, action: item.action }))
                    }
                    className={cn(
                      "h-9 rounded-full px-3.5",
                      item.variant === "outline" && "bg-card/60",
                    )}
                  >
                    <Icon className="size-3.5" />
                    {pendingKey === key ? "Working…" : item.label}
                  </Button>
                );
              })}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditing((value) => !value)}
                className="h-9 rounded-full bg-card/60 px-3.5"
              >
                <Pencil className="size-3.5" />
                {editing ? "Close" : "Edit"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Delete goal"
                onClick={() => setDeleteGoalOpen(true)}
                className="rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>

          <div className="rounded-2xl bg-card/70 p-4 ring-1 ring-border/60 sm:p-5">
            {progress.state === "no-milestones" ? (
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-foreground">Incomplete plan</p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  This goal has no milestones yet. Add a few checkpoints below and progress
                  will start tracking automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
                      {progress.percent}%
                    </p>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {progress.total === 0
                        ? "Marked complete"
                        : `${progress.completed} of ${progress.total} milestones completed`}
                    </p>
                  </div>
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Target className="size-[18px]" />
                  </span>
                </div>
                <Progress
                  value={progress.percent ?? 0}
                  className="h-2.5 bg-secondary"
                  aria-label="Goal progress"
                />
                {goal.status === "completed" ? (
                  <p className="text-xs text-muted-foreground">
                    Completed
                    {goal.completed_at
                      ? ` on ${formatDateLabel(goal.completed_at.slice(0, 10), {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}`
                      : ""}
                    . Take a moment to appreciate it.
                  </p>
                ) : null}
              </div>
            )}
          </div>

          {editing ? (
            <GoalEditForm goal={goal} onDone={() => setEditing(false)} />
          ) : null}
        </CardContent>
      </Card>

      {/* Milestones */}
      <Card className={CARD}>
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
          <div className="space-y-1">
            <CardTitle className="text-lg font-semibold tracking-tight">Milestones</CardTitle>
            <CardDescription>
              Checkpoints along the way — tick one off when you reach it.
            </CardDescription>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setMilestoneDialog({ open: true, milestone: null })}
            className="h-9 shrink-0 rounded-full px-3.5"
          >
            <Plus className="size-3.5" />
            Add milestone
          </Button>
        </CardHeader>
        <CardContent>
          {milestones.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-card/50 px-4 py-7 text-center">
              <p className="text-sm leading-relaxed text-muted-foreground">
                No milestones yet. Break the goal into two or three clear checkpoints — that
                is where momentum comes from.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setMilestoneDialog({ open: true, milestone: null })}
                className="mt-3 h-9 rounded-full bg-card/60 px-4"
              >
                <Plus className="size-3.5" />
                Add your first milestone
              </Button>
            </div>
          ) : (
            <ul className="space-y-2">
              {milestones.map((milestone, index) => {
                const done = milestone.status === "completed";
                return (
                  <li
                    key={milestone.id}
                    className="flex items-start gap-3 rounded-2xl bg-card/70 p-3.5 ring-1 ring-border/60"
                  >
                    <MilestoneToggleButton
                      milestoneId={milestone.id}
                      completed={done}
                      title={milestone.title}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p
                          className={cn(
                            "text-sm leading-snug font-medium text-foreground",
                            done && "text-muted-foreground line-through",
                          )}
                        >
                          {milestone.title}
                        </p>
                        <MilestoneStatusBadge status={milestone.status} />
                        {milestone.due_date ? (
                          <span className="text-xs text-muted-foreground">
                            {formatDateLabel(milestone.due_date, {
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        ) : null}
                      </div>
                      {milestone.description ? (
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {milestone.description}
                        </p>
                      ) : null}
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Actions for ${milestone.title}`}
                          className="shrink-0 rounded-full text-muted-foreground"
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48 rounded-2xl p-1.5">
                        {milestone.status !== "in_progress" ? (
                          <DropdownMenuItem
                            className="rounded-xl px-2 py-2"
                            onSelect={() =>
                              run(`milestone-status-${milestone.id}`, () =>
                                setMilestoneStatusAction({
                                  id: milestone.id,
                                  status: "in_progress",
                                }),
                              )
                            }
                          >
                            <Play className="size-4" />
                            Mark in progress
                          </DropdownMenuItem>
                        ) : null}
                        {milestone.status !== "completed" ? (
                          <DropdownMenuItem
                            className="rounded-xl px-2 py-2"
                            onSelect={() =>
                              run(`milestone-status-${milestone.id}`, () =>
                                setMilestoneStatusAction({
                                  id: milestone.id,
                                  status: "completed",
                                }),
                              )
                            }
                          >
                            <CheckCircle2 className="size-4" />
                            Mark completed
                          </DropdownMenuItem>
                        ) : null}
                        {milestone.status !== "pending" ? (
                          <DropdownMenuItem
                            className="rounded-xl px-2 py-2"
                            onSelect={() =>
                              run(`milestone-status-${milestone.id}`, () =>
                                setMilestoneStatusAction({
                                  id: milestone.id,
                                  status: "pending",
                                }),
                              )
                            }
                          >
                            <RotateCcw className="size-4" />
                            Mark pending
                          </DropdownMenuItem>
                        ) : null}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="rounded-xl px-2 py-2"
                          onSelect={() =>
                            setMilestoneDialog({ open: true, milestone })
                          }
                        >
                          <Pencil className="size-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={index === 0 || pending}
                          className="rounded-xl px-2 py-2"
                          onSelect={() =>
                            run(`milestone-move-${milestone.id}`, () =>
                              moveMilestoneAction({ id: milestone.id, direction: "up" }),
                            )
                          }
                        >
                          <ArrowUp className="size-4" />
                          Move up
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={index === milestones.length - 1 || pending}
                          className="rounded-xl px-2 py-2"
                          onSelect={() =>
                            run(`milestone-move-${milestone.id}`, () =>
                              moveMilestoneAction({ id: milestone.id, direction: "down" }),
                            )
                          }
                        >
                          <ArrowDown className="size-4" />
                          Move down
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          className="rounded-xl px-2 py-2"
                          onSelect={() => setDeletingMilestone(milestone)}
                        >
                          <Trash2 className="size-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Linked tasks */}
      <Card className={CARD}>
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
          <div className="space-y-1">
            <CardTitle className="text-lg font-semibold tracking-tight">
              Tasks moving this goal
            </CardTitle>
            <CardDescription>
              {tasks.length === 0
                ? "No tasks linked yet."
                : `${completedTasks} of ${tasks.length} ${tasks.length === 1 ? "task" : "tasks"} done.`}
            </CardDescription>
          </div>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-9 shrink-0 rounded-full bg-card/60 px-3.5"
          >
            <Link href={`/tasks?new=1&goal=${goal.id}`}>
              <Plus className="size-3.5" />
              Add task
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {tasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-card/50 px-4 py-7 text-center">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Turn the first milestone into something you can do this week — add a task and
                link it here.
              </p>
              <Button
                asChild
                size="sm"
                variant="outline"
                className="mt-3 h-9 rounded-full bg-card/60 px-4"
              >
                <Link href={`/tasks?new=1&goal=${goal.id}`}>
                  <Plus className="size-3.5" />
                  Add a task for this goal
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {tasks.map((task) => {
                const done = task.status === "completed";
                return (
                  <li
                    key={task.id}
                    className="flex items-start gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-card/70"
                  >
                    <TaskCheckButton
                      taskId={task.id}
                      completed={done}
                      title={task.title}
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "text-sm leading-snug font-medium text-foreground",
                          done && "text-muted-foreground line-through",
                        )}
                      >
                        {task.title}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <DueBadge
                          dueDate={task.due_date}
                          today={today}
                          status={task.status}
                        />
                        <PriorityBadge priority={task.priority} />
                        {task.milestoneTitle ? (
                          <span className="inline-flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                            <Target className="size-3 shrink-0" />
                            <span className="truncate">{task.milestoneTitle}</span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <MilestoneDialog
        goalId={goal.id}
        open={milestoneDialog.open}
        milestone={milestoneDialog.milestone}
        onOpenChange={(open) =>
          setMilestoneDialog((current) => ({ ...current, open, milestone: open ? current.milestone : null }))
        }
      />

      <ConfirmDialog
        open={deleteGoalOpen}
        onOpenChange={setDeleteGoalOpen}
        title="Delete this goal?"
        description="This permanently deletes the goal and its milestones. Any tasks linked to it stay in your task list, just unlinked."
        confirmLabel="Delete goal"
        pendingLabel="Deleting…"
        onConfirm={async () => {
          const result = await deleteGoalAction({ id: goal.id });
          if (result.status === "success") {
            router.push("/goals");
            router.refresh();
          }
          return result;
        }}
      />

      <ConfirmDialog
        open={deletingMilestone !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingMilestone(null);
        }}
        title="Delete this milestone?"
        description={
          deletingMilestone
            ? `“${deletingMilestone.title}” will be removed from this goal. Tasks linked to it are kept.`
            : ""
        }
        confirmLabel="Delete milestone"
        pendingLabel="Deleting…"
        onConfirm={async () => {
          if (!deletingMilestone) return;
          return deleteMilestoneAction({ id: deletingMilestone.id });
        }}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
