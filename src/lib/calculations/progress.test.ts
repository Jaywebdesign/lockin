import { describe, expect, it } from "vitest";

import {
  calculateDailyTaskProgress,
  calculateGoalProgress,
  calculateTaskStats,
  getOverdueTasks,
  getUpcomingTasks,
  isTaskOverdue,
  sortTasksForList,
} from "./progress";
import type { Task } from "@/types/domain";

const TODAY = "2026-12-26";

function task(partial: Partial<Task> & Pick<Task, "id" | "title">): Task {
  return {
    user_id: "u1",
    goal_id: null,
    milestone_id: null,
    description: null,
    due_date: null,
    due_time: null,
    priority: "medium",
    status: "pending",
    completed_at: null,
    reminder_at: null,
    created_at: "2026-12-20T00:00:00Z",
    updated_at: "2026-12-20T00:00:00Z",
    ...partial,
  };
}

describe("calculateGoalProgress", () => {
  it("shows an incomplete-plan state when there are no milestones", () => {
    expect(calculateGoalProgress({ status: "active" }, [])).toEqual({
      state: "no-milestones",
      percent: null,
      completed: 0,
      total: 0,
    });
  });

  it("calculates progress from completed milestones", () => {
    expect(
      calculateGoalProgress({ status: "active" }, [
        { status: "completed" },
        { status: "completed" },
        { status: "pending" },
        { status: "in_progress" },
      ]),
    ).toEqual({ state: "ready", percent: 50, completed: 2, total: 4 });
  });

  it("never auto-completes a goal as active; completion is explicit", () => {
    // A passed target date is not an input here — only status and milestones.
    expect(calculateGoalProgress({ status: "paused" }, [{ status: "pending" }])).toEqual({
      state: "ready",
      percent: 0,
      completed: 0,
      total: 1,
    });
  });

  it("shows 100% for explicitly completed goals", () => {
    expect(
      calculateGoalProgress({ status: "completed" }, [{ status: "pending" }, { status: "pending" }]),
    ).toEqual({ state: "ready", percent: 100, completed: 0, total: 2 });
  });
});

describe("task progress and overdue logic", () => {
  it("returns no-tasks (not 0%) when nothing is due today", () => {
    expect(calculateDailyTaskProgress([], TODAY)).toEqual({
      state: "no-tasks",
      percent: null,
      completed: 0,
      total: 0,
    });
    expect(
      calculateDailyTaskProgress(
        [task({ id: "1", title: "Undated" }), task({ id: "2", title: "Tomorrow", due_date: "2026-12-27" })],
        TODAY,
      ).state,
    ).toBe("no-tasks");
  });

  it("calculates daily completion from tasks due today only", () => {
    const tasks = [
      task({ id: "1", title: "Done today", due_date: TODAY, status: "completed" }),
      task({ id: "2", title: "Pending today", due_date: TODAY }),
      task({ id: "3", title: "Overdue", due_date: "2026-12-24" }),
      task({ id: "4", title: "Undated", status: "completed" }),
    ];
    expect(calculateDailyTaskProgress(tasks, TODAY)).toEqual({
      state: "ready",
      percent: 50,
      completed: 1,
      total: 2,
    });
  });

  it("flags only pending tasks before today as overdue", () => {
    expect(isTaskOverdue(task({ id: "1", title: "Old", due_date: "2026-12-25" }), TODAY)).toBe(true);
    expect(isTaskOverdue(task({ id: "2", title: "Today", due_date: TODAY }), TODAY)).toBe(false);
    expect(
      isTaskOverdue(task({ id: "3", title: "Done", due_date: "2026-12-25", status: "completed" }), TODAY),
    ).toBe(false);
    expect(isTaskOverdue(task({ id: "4", title: "Undated" }), TODAY)).toBe(false);

    const overdue = getOverdueTasks(
      [
        task({ id: "b", title: "B", due_date: "2026-12-25" }),
        task({ id: "a", title: "A", due_date: "2026-12-20" }),
        task({ id: "c", title: "C", due_date: TODAY }),
      ],
      TODAY,
    );
    expect(overdue.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("lists upcoming pending tasks within the window", () => {
    const upcoming = getUpcomingTasks(
      [
        task({ id: "1", title: "Tomorrow", due_date: "2026-12-27" }),
        task({ id: "2", title: "Next week", due_date: "2027-01-02" }),
        task({ id: "3", title: "Outside", due_date: "2027-01-20" }),
        task({ id: "4", title: "Done", due_date: "2026-12-27", status: "completed" }),
      ],
      TODAY,
      7,
    );
    expect(upcoming.map((item) => item.id)).toEqual(["1", "2"]);
  });

  it("summarises task stats", () => {
    const stats = calculateTaskStats(
      [
        task({ id: "1", title: "Done today", due_date: TODAY, status: "completed" }),
        task({ id: "2", title: "Pending today", due_date: TODAY }),
        task({ id: "3", title: "Overdue", due_date: "2026-12-24" }),
        task({ id: "4", title: "Later", due_date: "2026-12-28" }),
        task({ id: "5", title: "Undated" }),
      ],
      TODAY,
    );
    expect(stats).toEqual({
      total: 5,
      completed: 1,
      pending: 4,
      overdue: 1,
      dueToday: 2,
      dueTodayCompleted: 1,
      dueTodayPercent: 50,
      upcoming: 1,
    });
  });

  it("sorts overdue pending first, then priority, date, and completed last", () => {
    const sorted = sortTasksForList(
      [
        task({ id: "done", title: "Done", due_date: "2026-12-20", status: "completed" }),
        task({ id: "later-low", title: "Later low", due_date: "2026-12-28", priority: "low" }),
        task({ id: "later-high", title: "Later high", due_date: "2026-12-28", priority: "high" }),
        task({ id: "overdue", title: "Overdue", due_date: "2026-12-24", priority: "low" }),
        task({ id: "undated", title: "Undated" }),
        task({ id: "today-high", title: "Today high", due_date: TODAY, priority: "high" }),
      ],
      TODAY,
    );
    expect(sorted.map((item) => item.id)).toEqual([
      "overdue",
      "today-high",
      "later-high",
      "later-low",
      "undated",
      "done",
    ]);
  });
});
