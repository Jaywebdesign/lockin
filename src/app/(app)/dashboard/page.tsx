import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Flame,
  ListTodo,
  Plus,
  Repeat,
  Sparkles,
  Target,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { HabitCheckButton } from "@/components/features/habits/habit-check-button";
import { TaskCheckButton } from "@/components/features/tasks/task-check-button";
import { DueBadge, PriorityBadge } from "@/components/shared/badges";
import { Mascot } from "@/components/shared/mascot";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  calculateGoalProgress,
  calculateTaskStats,
  getOverdueTasks,
  getUpcomingTasks,
  sortTasksForList,
} from "@/lib/calculations/progress";
import { calculateHabitStats, describeHabitSchedule } from "@/lib/calculations/habits";
import { requireAppContext } from "@/lib/data/auth";
import { getNotificationFeed } from "@/lib/data/notifications";
import { loadGoals, loadHabitsWithLogs, loadTasks } from "@/lib/data/queries";
import {
  formatLongDate,
  formatTime12h,
  getHourInTimezone,
  getTodayInTimezone,
  relativeDaysText,
  timeAgo,
} from "@/lib/dates/calendar";
import { sortGoalsForDisplay } from "@/lib/sorting";
import { cn } from "@/lib/utils";
import type { NotificationType } from "@/types/domain";

export const metadata: Metadata = {
  title: "Today",
  description: "Your daily focus: today's priorities, habits, and active goals.",
};

const CARD =
  "rounded-3xl border-0 ring-1 ring-border/70 ambient-panel soft-shadow [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]";

const NOTIFICATION_META: Record<NotificationType, { icon: LucideIcon; className: string }> = {
  task: { icon: ListTodo, className: "bg-primary/10 text-primary" },
  habit: {
    icon: Repeat,
    className:
      "bg-[color-mix(in_oklab,var(--chart-2)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-2)_72%,var(--foreground))]",
  },
  goal: {
    icon: Target,
    className:
      "bg-[color-mix(in_oklab,var(--chart-3)_18%,transparent)] text-[color:color-mix(in_oklab,var(--chart-3)_60%,var(--foreground))]",
  },
  system: {
    icon: Sparkles,
    className:
      "bg-[color-mix(in_oklab,var(--chart-5)_14%,transparent)] text-[color:color-mix(in_oklab,var(--chart-5)_75%,var(--foreground))]",
  },
};

const FIRST_STEPS = [
  {
    step: "1",
    title: "Create a goal",
    description: "Name the outcome you're after.",
    href: "/goals/new",
    cta: "New goal",
    icon: Target,
  },
  {
    step: "2",
    title: "Add your next task",
    description: "Something small you can finish soon.",
    href: "/tasks?new=1",
    cta: "Add task",
    icon: ListTodo,
  },
  {
    step: "3",
    title: "Pick a habit",
    description: "A routine that moves you forward.",
    href: "/habits?new=1",
    cta: "New habit",
    icon: Repeat,
  },
];

export default async function DashboardPage() {
  const { user, profile } = await requireAppContext();

  const timeZone = profile.timezone || "Africa/Lagos";
  const now = new Date();
  const today = getTodayInTimezone(timeZone, now);
  const hour = getHourInTimezone(timeZone, now);
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = profile.full_name?.trim().split(/\s+/)[0] || "there";

  const [tasks, goals, habitData, feed] = await Promise.all([
    loadTasks(),
    loadGoals(),
    loadHabitsWithLogs(),
    getNotificationFeed({ user, profile }),
  ]);

  const todayTasks = sortTasksForList(
    tasks.filter((task) => task.due_date === today),
    today,
  );
  const stats = calculateTaskStats(tasks, today);
  const overdueTasks = getOverdueTasks(tasks, today).slice(0, 4);
  const upcomingTasks = getUpcomingTasks(tasks, today, 7).slice(0, 5);

  const allActiveGoals = sortGoalsForDisplay(goals.filter((goal) => goal.status === "active"));
  const activeGoalCards = allActiveGoals.slice(0, 3).map((goal) => ({
    goal,
    progress: calculateGoalProgress(goal, goal.milestones),
  }));

  const activeHabits = habitData.habits.filter((habit) => habit.is_active);
  const habitRows = activeHabits.map((habit) => ({
    habit,
    stats: calculateHabitStats(habit, habitData.logs, today),
  }));
  const todayHabits = habitRows.filter((row) => row.stats.scheduledToday);
  const habitsDoneToday = todayHabits.filter((row) => row.stats.completedToday).length;
  const bestStreak = habitRows.reduce(
    (best, row) => Math.max(best, row.stats.currentStreak),
    0,
  );

  const notifications = feed.notifications.slice(0, 4);
  const isBrandNew = tasks.length === 0 && goals.length === 0 && habitData.habits.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formatLongDate(today)}
        title={`${greeting}, ${firstName}`}
        description="Here's what deserves your attention today — nothing more, nothing less."
        actions={
          <>
            <Button
              asChild
              variant="outline"
              className="h-10 rounded-full bg-card/60 px-4"
            >
              <Link href="/goals/new">
                <Target className="size-4" />
                New goal
              </Link>
            </Button>
            <Button asChild className="h-10 rounded-full px-5">
              <Link href="/tasks?new=1">
                <Plus className="size-4" />
                Add task
              </Link>
            </Button>
          </>
        }
      />

      {isBrandNew ? (
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-primary/[0.13] via-card to-[color-mix(in_oklab,var(--chart-4)_10%,var(--card))] p-6 ring-1 ring-border/70 soft-shadow sm:p-8">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <Mascot size="md" />
            <div className="flex-1">
              <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                Let&apos;s turn one intention into a plan
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                Start with a goal you care about, break it into a milestone or two, then pick
                the very next small step. It only takes a minute — and you can change anything
                later.
              </p>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {FIRST_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.step}
                  href={item.href}
                  className="group flex flex-col rounded-2xl bg-card/80 p-4 ring-1 ring-border/60 transition-all hover:ring-primary/40 hover:soft-shadow"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </span>
                    <span className="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground/70">
                      STEP {item.step}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                  <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-primary">
                    {item.cta}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's focus"
          value={stats.dueTodayPercent === null ? "—" : `${stats.dueTodayPercent}%`}
          hint={
            stats.dueToday === 0
              ? "Nothing due today yet"
              : `${stats.dueTodayCompleted} of ${stats.dueToday} tasks due today done`
          }
          icon={CheckCircle2}
          accent="primary"
        />
        <StatCard
          label="Active goals"
          value={allActiveGoals.length}
          hint={
            allActiveGoals.length === 0
              ? "Set a goal to aim at"
              : `Across ${goals.filter((goal) => goal.status === "completed").length} completed`
          }
          icon={Target}
          accent="blue"
        />
        <StatCard
          label="Habits today"
          value={`${habitsDoneToday} / ${todayHabits.length}`}
          hint={
            todayHabits.length === 0
              ? activeHabits.length === 0
                ? "No habits yet"
                : "A rest day — nothing scheduled"
              : habitsDoneToday === todayHabits.length
                ? "All checked in. Lovely."
                : "Check in when you're ready"
          }
          icon={Repeat}
          accent="pink"
        />
        <StatCard
          label="Best streak"
          value={bestStreak > 0 ? `${bestStreak}d` : "—"}
          hint={
            bestStreak > 0
              ? "Keep the chain alive today"
              : "Consistency builds one day at a time"
          }
          icon={Flame}
          accent="flame"
        />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
        {/* Left column */}
        <div className="space-y-5">
          <Card className={CARD}>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="text-lg font-semibold tracking-tight">
                  Today&apos;s priorities
                </CardTitle>
                <CardDescription>
                  Tasks due today — tick them off as you go.
                </CardDescription>
              </div>
              {stats.dueTodayPercent !== null ? (
                <span className="shrink-0 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary tabular-nums">
                  {stats.dueTodayPercent}%
                </span>
              ) : null}
            </CardHeader>
            <CardContent>
              {todayTasks.length === 0 ? (
                <div className="flex flex-col items-start gap-3 rounded-2xl bg-card/70 p-5 ring-1 ring-border/60 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Nothing is due today. Add one priority, or take the space to breathe —
                    both count.
                  </p>
                  <Button asChild size="sm" className="h-9 shrink-0 rounded-full px-4">
                    <Link href="/tasks?new=1">
                      <Plus className="size-3.5" />
                      Add a task
                    </Link>
                  </Button>
                </div>
              ) : (
                <>
                  <Progress
                    value={stats.dueTodayPercent ?? 0}
                    className="h-2 bg-secondary"
                    aria-label="Daily task progress"
                  />
                  <ul className="mt-4 space-y-0.5">
                    {todayTasks.map((task) => {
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
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                              <PriorityBadge priority={task.priority} />
                              {task.due_time ? (
                                <span className="text-xs text-muted-foreground">
                                  {formatTime12h(task.due_time)}
                                </span>
                              ) : null}
                              {task.goalTitle ? (
                                <span className="inline-flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                                  <Target className="size-3 shrink-0" />
                                  <span className="truncate">{task.goalTitle}</span>
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </CardContent>
          </Card>

          {overdueTasks.length > 0 ? (
            <Card className="rounded-3xl border-0 bg-[color-mix(in_oklab,var(--destructive)_5%,var(--card))] ring-1 ring-destructive/15 [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
              <CardHeader className="flex flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
                    <TriangleAlert className="size-4" />
                  </span>
                  <div>
                    <CardTitle className="text-base font-semibold tracking-tight">
                      Needs a little attention
                    </CardTitle>
                    <CardDescription>
                      {stats.overdue} overdue {stats.overdue === 1 ? "task" : "tasks"} — reschedule
                      or knock them out.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-0.5">
                  {overdueTasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-start gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-card/70"
                    >
                      <TaskCheckButton
                        taskId={task.id}
                        completed={false}
                        title={task.title}
                        className="mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm leading-snug font-medium text-foreground">
                          {task.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <DueBadge dueDate={task.due_date} today={today} />
                          <PriorityBadge priority={task.priority} />
                          {task.goalTitle ? (
                            <span className="inline-flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                              <Target className="size-3 shrink-0" />
                              <span className="truncate">{task.goalTitle}</span>
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                {stats.overdue > overdueTasks.length ? (
                  <Link
                    href="/tasks"
                    className="mt-3 inline-flex items-center gap-1 px-2 text-xs font-medium text-primary underline-offset-4 hover:underline"
                  >
                    View all {stats.overdue} overdue tasks
                    <ArrowRight className="size-3.5" />
                  </Link>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <Card className={CARD}>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="text-lg font-semibold tracking-tight">
                  Goals in motion
                </CardTitle>
                <CardDescription>Your active goals and how far along they are.</CardDescription>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="-mr-1 h-8 shrink-0 rounded-full px-3 text-xs text-muted-foreground"
              >
                <Link href="/goals">
                  All goals
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {activeGoalCards.length === 0 ? (
                <div className="flex flex-col items-start gap-3 rounded-2xl bg-card/70 p-5 ring-1 ring-border/60 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {goals.length === 0
                      ? "No goals yet. What would make this season feel worth it?"
                      : "No active goals right now. Resume one or set a new aim."}
                  </p>
                  <Button asChild size="sm" className="h-9 shrink-0 rounded-full px-4">
                    <Link href="/goals/new">
                      <Plus className="size-3.5" />
                      New goal
                    </Link>
                  </Button>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {activeGoalCards.map(({ goal, progress }) => (
                    <li key={goal.id}>
                      <Link
                        href={`/goals/${goal.id}`}
                        className="group block rounded-2xl bg-card/70 p-4 ring-1 ring-border/60 transition-all hover:ring-primary/35"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                              {goal.title}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Target {goal.target_date} · {relativeDaysText(goal.target_date, today)}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                            {progress.state === "no-milestones"
                              ? "—"
                              : `${progress.percent}%`}
                          </span>
                        </div>
                        {progress.state === "no-milestones" ? (
                          <p className="mt-3 text-xs text-muted-foreground">
                            No milestones yet — add a few to see progress here.
                          </p>
                        ) : (
                          <div className="mt-3 flex items-center gap-3">
                            <Progress
                              value={progress.percent ?? 0}
                              className="h-1.5 flex-1 bg-secondary"
                            />
                            <span className="shrink-0 text-[11px] text-muted-foreground">
                              {progress.completed}/{progress.total} milestones
                            </span>
                          </div>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <Card className={CARD}>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="text-lg font-semibold tracking-tight">
                  Today&apos;s habits
                </CardTitle>
                <CardDescription>Small check-ins keep the streak alive.</CardDescription>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="-mr-1 h-8 shrink-0 rounded-full px-3 text-xs text-muted-foreground"
              >
                <Link href="/habits">
                  All
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {todayHabits.length === 0 ? (
                <div className="rounded-2xl bg-card/70 p-5 ring-1 ring-border/60">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {activeHabits.length === 0
                      ? "No active habits yet. Pick one small routine you can repeat this week."
                      : "Nothing scheduled for today — enjoy the rest day."}
                  </p>
                  {activeHabits.length === 0 ? (
                    <Button asChild size="sm" className="mt-3 h-9 rounded-full px-4">
                      <Link href="/habits?new=1">
                        <Plus className="size-3.5" />
                        New habit
                      </Link>
                    </Button>
                  ) : null}
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {todayHabits.map(({ habit, stats: habitStats }) => (
                    <li
                      key={habit.id}
                      className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-card/70"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {habit.title}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                          {habitStats.currentStreak > 0 ? (
                            <span className="inline-flex items-center gap-1 font-medium text-[color:color-mix(in_oklab,var(--chart-2)_75%,var(--foreground))]">
                              <Flame className="size-3" />
                              {habitStats.currentStreak} day streak
                            </span>
                          ) : (
                            <span>{describeHabitSchedule(habit)}</span>
                          )}
                          {habit.reminder_time ? (
                            <span>· {formatTime12h(habit.reminder_time)}</span>
                          ) : null}
                        </p>
                      </div>
                      <HabitCheckButton
                        habitId={habit.id}
                        checked={habitStats.completedToday}
                        title={habit.title}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className={CARD}>
            <CardHeader className="space-y-1">
              <CardTitle className="text-lg font-semibold tracking-tight">
                Coming up
              </CardTitle>
              <CardDescription>Pending tasks due in the next 7 days.</CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingTasks.length === 0 ? (
                <p className="rounded-2xl bg-card/70 p-4 text-sm leading-relaxed text-muted-foreground ring-1 ring-border/60">
                  Nothing due in the next week. A clear runway.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {upcomingTasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-start gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-card/70"
                    >
                      <TaskCheckButton
                        taskId={task.id}
                        completed={false}
                        title={task.title}
                        size="sm"
                        className="mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {task.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <DueBadge dueDate={task.due_date} today={today} />
                          {task.goalTitle ? (
                            <span className="inline-flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                              <Target className="size-3 shrink-0" />
                              <span className="truncate">{task.goalTitle}</span>
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className={CARD}>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="text-lg font-semibold tracking-tight">
                  Reminders
                </CardTitle>
                <CardDescription>The latest nudges, right on time.</CardDescription>
              </div>
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-2xl",
                  feed.unreadCount > 0
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <Bell className="size-4" />
              </span>
            </CardHeader>
            <CardContent>
              {notifications.length === 0 ? (
                <p className="rounded-2xl bg-card/70 p-4 text-sm leading-relaxed text-muted-foreground ring-1 ring-border/60">
                  No reminders yet. Set a reminder time on a task or habit and it will land
                  here.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {notifications.map((notification) => {
                    const meta = NOTIFICATION_META[notification.type] ?? NOTIFICATION_META.system;
                    const Icon = meta.icon;
                    const unread = !notification.read_at;
                    return (
                      <li
                        key={notification.id}
                        className="flex items-start gap-3 rounded-2xl px-2 py-2.5"
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl",
                            meta.className,
                          )}
                        >
                          <Icon className="size-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              "flex items-center gap-1.5 text-sm",
                              unread
                                ? "font-semibold text-foreground"
                                : "font-medium text-foreground/80",
                            )}
                          >
                            <span className="truncate">{notification.title}</span>
                            {unread ? (
                              <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                            ) : null}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {notification.message}
                          </p>
                          <p className="mt-1 text-[11px] text-muted-foreground/80">
                            {timeAgo(notification.created_at)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              {notifications.length > 0 ? (
                <p className="mt-2 px-2 text-[11px] leading-relaxed text-muted-foreground">
                  Open the bell in the header to mark reminders as read.
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
