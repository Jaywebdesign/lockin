"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BellRing,
  CalendarClock,
  ListTodo,
  Pencil,
  Plus,
  Target,
  Trash2,
} from "lucide-react";

import { deleteTaskAction } from "@/actions/tasks";
import { TaskCheckButton } from "@/components/features/tasks/task-check-button";
import { DueBadge, PriorityBadge } from "@/components/shared/badges";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { sortTasksForList } from "@/lib/calculations/progress";
import { formatTimestamp } from "@/lib/dates/calendar";
import { cn } from "@/lib/utils";
import type { GoalOption, TaskView } from "@/types/domain";

import { TaskFormDialog } from "./task-form-dialog";

type Filter = "all" | "today" | "upcoming" | "overdue" | "completed";

export function TasksBoard({
  tasks,
  goalOptions,
  today,
  timeZone,
  openNew,
  initialGoalId,
}: {
  tasks: TaskView[];
  goalOptions: GoalOption[];
  today: string;
  timeZone: string;
  openNew: boolean;
  initialGoalId: string;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskView | null>(null);
  const [urlDialogDismissed, setUrlDialogDismissed] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TaskView | null>(null);

  // Quick links like /tasks?new=1 (or from a goal page) open the dialog
  // without an effect: the URL flag drives visibility until the dialog
  // closes. Closing tidies the URL so a refresh doesn't reopen it, and the
  // goal preselection stays stable while the dialog is open because the URL
  // only changes on close.
  if (!openNew && urlDialogDismissed) setUrlDialogDismissed(false);
  const formOpen = (openNew && !urlDialogDismissed) || dialogOpen;

  function handleFormOpenChange(next: boolean) {
    if (!next && openNew) {
      setUrlDialogDismissed(true);
      router.replace("/tasks", { scroll: false });
    }
    setDialogOpen(next);
    if (!next) setEditingTask(null);
  }

  const isOverdue = (task: TaskView) =>
    task.status === "pending" && Boolean(task.due_date) && task.due_date! < today;

  const buckets: Record<Filter, TaskView[]> = {
    all: tasks,
    today: tasks.filter((task) => task.due_date === today),
    upcoming: tasks.filter(
      (task) => task.status === "pending" && Boolean(task.due_date) && task.due_date! > today,
    ),
    overdue: tasks.filter(isOverdue),
    completed: tasks.filter((task) => task.status === "completed"),
  };

  const FILTERS: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "today", label: "Today" },
    { value: "upcoming", label: "Upcoming" },
    { value: "overdue", label: "Overdue" },
    { value: "completed", label: "Completed" },
  ];

  const visible = sortTasksForList(buckets[filter], today);

  function openCreate() {
    setEditingTask(null);
    setDialogOpen(true);
  }

  function openEdit(task: TaskView) {
    setEditingTask(task);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="One step at a time"
        title="Tasks"
        description="Everything on your list, in one calm place. Filter to what matters right now — or get everything out of your head first."
        actions={
          <Button type="button" onClick={openCreate} className="h-10 rounded-full px-5">
            <Plus className="size-4" />
            Add task
          </Button>
        }
      />

      {tasks.length === 0 ? (
        <EmptyState
          title="Your list is clear"
          description="Nothing to do yet. Add the next small step toward a goal — or something simple for today — and it will show up right here."
          actionHref="/tasks?new=1"
          actionLabel="Add your first task"
          actionIcon={Plus}
          secondaryHref="/goals/new"
          secondaryLabel="Create a goal instead"
        />
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Filter tasks"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FILTERS.map((item) => {
              const active = filter === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(item.value)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active
                      ? "bg-primary text-primary-foreground shadow-[0_10px_22px_-12px_color-mix(in_oklab,var(--primary)_80%,transparent)]"
                      : "bg-card/70 text-muted-foreground ring-1 ring-border/70 hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[11px] leading-5 tabular-nums",
                      active
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {buckets[item.value].length}
                  </span>
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border/80 bg-card/50 px-6 py-10 text-center">
              <CalendarClock className="size-6 text-muted-foreground/60" />
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                {filter === "overdue"
                  ? "Nothing overdue. Beautifully on top of things."
                  : filter === "today"
                    ? "Nothing due today. Add a priority for today or enjoy the breathing room."
                    : filter === "upcoming"
                      ? "Nothing scheduled ahead. A clear runway for the week."
                      : filter === "completed"
                        ? "No completed tasks yet. Tick one off and it will land here."
                        : "No tasks in this view."}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {filter === "today" || filter === "all" ? (
                  <Button
                    type="button"
                    size="sm"
                    className="h-9 rounded-full px-4"
                    onClick={openCreate}
                  >
                    <Plus className="size-3.5" />
                    Add task
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-full bg-card/60 px-4"
                  onClick={() => setFilter("all")}
                >
                  Show all tasks
                </Button>
              </div>
            </div>
          ) : (
            <ul className="space-y-2">
              {visible.map((task) => {
                const done = task.status === "completed";
                return (
                  <li
                    key={task.id}
                    className={cn(
                      "group flex items-start gap-3 rounded-3xl bg-card/75 p-4 ring-1 ring-border/70 transition-colors sm:px-5",
                      done && "bg-card/45",
                    )}
                  >
                    <TaskCheckButton
                      taskId={task.id}
                      completed={done}
                      title={task.title}
                      size="lg"
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "text-[15px] leading-snug font-medium text-foreground",
                          done && "text-muted-foreground line-through",
                        )}
                      >
                        {task.title}
                      </p>
                      {task.description ? (
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                          {task.description}
                        </p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <PriorityBadge priority={task.priority} />
                        <DueBadge
                          dueDate={task.due_date}
                          today={today}
                          status={task.status}
                        />
                        {task.reminder_at ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/8 px-2 py-0.5 text-[11px] font-medium text-primary">
                            <BellRing className="size-3" />
                            {formatTimestamp(task.reminder_at, timeZone, {
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </span>
                        ) : null}
                        {task.goal_id && task.goalTitle ? (
                          <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            <Target className="size-3 shrink-0" />
                            <span className="max-w-44 truncate">{task.goalTitle}</span>
                          </span>
                        ) : null}
                        {task.milestoneTitle ? (
                          <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary/8 px-2 py-0.5 text-[11px] font-medium text-primary">
                            <ListTodo className="size-3 shrink-0" />
                            <span className="max-w-44 truncate">{task.milestoneTitle}</span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${task.title}`}
                        onClick={() => openEdit(task)}
                        className="rounded-full text-muted-foreground"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${task.title}`}
                        onClick={() => setDeleteTarget(task)}
                        className="rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <TaskFormDialog
        open={formOpen}
        onOpenChange={handleFormOpenChange}
        task={editingTask}
        goalOptions={goalOptions}
        timeZone={timeZone}
        today={today}
        defaultGoalId={editingTask ? undefined : initialGoalId || undefined}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete this task?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” will be removed permanently. This can't be undone.`
            : ""
        }
        confirmLabel="Delete task"
        pendingLabel="Deleting…"
        onConfirm={async () => {
          if (!deleteTarget) return;
          return deleteTaskAction({ id: deleteTarget.id });
        }}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
