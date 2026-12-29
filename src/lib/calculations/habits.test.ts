import { describe, expect, it } from "vitest";

import type { Habit, HabitLog } from "@/types/domain";

import {
  buildHabitHistory,
  calculateHabitStats,
  describeHabitSchedule,
  getScheduledDates,
  isHabitScheduledOn,
} from "./habits";

function habit(partial: Partial<Habit> = {}): Habit {
  return {
    id: "h1",
    user_id: "u1",
    title: "Read",
    description: null,
    frequency: "daily",
    target_days: [],
    reminder_time: null,
    start_date: "2026-12-20",
    is_active: true,
    created_at: "2026-12-20T00:00:00Z",
    updated_at: "2026-12-20T00:00:00Z",
    ...partial,
  };
}

function log(completion_date: string, habit_id = "h1"): HabitLog {
  return {
    id: `log-${completion_date}`,
    habit_id,
    user_id: "u1",
    completion_date,
    completed_at: `${completion_date}T08:00:00Z`,
  };
}

describe("habit schedules", () => {
  it("schedules daily habits from their start date", () => {
    const h = habit();
    expect(isHabitScheduledOn(h, "2026-12-19")).toBe(false);
    expect(isHabitScheduledOn(h, "2026-12-20")).toBe(true);
    expect(getScheduledDates(h, "2026-12-20", "2026-12-26")).toHaveLength(7);
  });

  it("schedules weekly habits only on target days", () => {
    // Mon(1), Wed(3), Fri(5)
    const h = habit({ frequency: "weekly", target_days: [1, 3, 5], start_date: "2026-12-21" });
    expect(getScheduledDates(h, "2026-12-20", "2026-12-27")).toEqual([
      "2026-12-21",
      "2026-12-23",
      "2026-12-25",
    ]);
    expect(isHabitScheduledOn(h, "2026-12-26")).toBe(false); // Saturday
  });

  it("describes schedules in plain language", () => {
    expect(describeHabitSchedule(habit())).toBe("Every day");
    expect(describeHabitSchedule(habit({ frequency: "weekly", target_days: [5, 1, 3] }))).toBe(
      "Mon, Wed, Fri",
    );
  });
});

describe("habit consistency", () => {
  it("ignores unscheduled days when measuring consistency", () => {
    // Mon/Wed/Fri habit starting Mon Dec 21; today is Sat Dec 26.
    // Scheduled: Mon 21, Wed 23, Fri 25 => 3 expected. Completed Mon + Fri.
    const h = habit({ frequency: "weekly", target_days: [1, 3, 5], start_date: "2026-12-21" });
    const stats = calculateHabitStats(h, [log("2026-12-21"), log("2026-12-25")], "2026-12-26");
    expect(stats.expected).toBe(3);
    expect(stats.completed).toBe(2);
    expect(stats.consistency).toBe(67);
  });

  it("does not count future scheduled dates", () => {
    const h = habit({ frequency: "weekly", target_days: [1, 3, 5], start_date: "2026-12-21" });
    const stats = calculateHabitStats(h, [log("2026-12-21")], "2026-12-22");
    expect(stats.expected).toBe(1);
    expect(stats.consistency).toBe(100);
  });

  it("ignores logs on unscheduled days", () => {
    const h = habit({ frequency: "weekly", target_days: [1], start_date: "2026-12-21" });
    const stats = calculateHabitStats(h, [log("2026-12-21"), log("2026-12-22")], "2026-12-23");
    expect(stats.expected).toBe(1);
    expect(stats.completed).toBe(1);
    expect(stats.consistency).toBe(100);
  });

  it("returns null consistency before the habit starts", () => {
    const h = habit({ start_date: "2026-12-28" });
    const stats = calculateHabitStats(h, [], "2026-12-26");
    expect(stats.expected).toBe(0);
    expect(stats.consistency).toBeNull();
  });
});

describe("habit streaks", () => {
  it("counts consecutive days for a daily habit", () => {
    const h = habit({ start_date: "2026-12-20" });
    const logs = [log("2026-12-23"), log("2026-12-24"), log("2026-12-25"), log("2026-12-26")];
    const stats = calculateHabitStats(h, logs, "2026-12-26");
    expect(stats.currentStreak).toBe(4);
    expect(stats.longestStreak).toBe(4);
    expect(stats.completedToday).toBe(true);
  });

  it("does not break a streak just because today is not done yet", () => {
    const h = habit({ start_date: "2026-12-20" });
    const logs = [log("2026-12-23"), log("2026-12-24"), log("2026-12-25")];
    const stats = calculateHabitStats(h, logs, "2026-12-26");
    expect(stats.currentStreak).toBe(3);
    expect(stats.completedToday).toBe(false);
    expect(stats.longestStreak).toBe(3);
  });

  it("resets the current streak after a missed scheduled day", () => {
    const h = habit({ start_date: "2026-12-20" });
    const logs = [log("2026-12-20"), log("2026-12-21"), log("2026-12-22"), log("2026-12-24")];
    const stats = calculateHabitStats(h, logs, "2026-12-26");
    // Dec 25 is a missed scheduled day; Dec 26 still pending.
    expect(stats.currentStreak).toBe(0);
    expect(stats.longestStreak).toBe(3);
  });

  it("keeps weekday streaks across unscheduled weekends", () => {
    // Weekdays only (Mon-Fri). Start Mon Dec 14. Today Sat Dec 26.
    // Completed every weekday Dec 14-18 and Dec 21-25 = 10 occurrences.
    const h = habit({ frequency: "weekly", target_days: [1, 2, 3, 4, 5], start_date: "2026-12-14" });
    const logs = [
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
    ].map((date) => log(date));
    const stats = calculateHabitStats(h, logs, "2026-12-26");
    expect(stats.currentStreak).toBe(10);
    expect(stats.longestStreak).toBe(10);
    expect(stats.consistency).toBe(100);
  });

  it("only counts scheduled occurrences for a Mon/Wed/Fri habit", () => {
    // Start Mon Dec 7. Through Sat Dec 26: Dec 7,9,11,14,16,18,21,23,25 = 9 occurrences.
    // Completed all except Dec 16 => current streak 4 (18,21,23,25), longest 4 (7-14).
    const h = habit({ frequency: "weekly", target_days: [1, 3, 5], start_date: "2026-12-07" });
    const logs = [
      "2026-12-07",
      "2026-12-09",
      "2026-12-11",
      "2026-12-14",
      "2026-12-18",
      "2026-12-21",
      "2026-12-23",
      "2026-12-25",
    ].map((date) => log(date));
    const stats = calculateHabitStats(h, logs, "2026-12-26");
    expect(stats.expected).toBe(9);
    expect(stats.completed).toBe(8);
    expect(stats.currentStreak).toBe(4);
    expect(stats.longestStreak).toBe(4);
  });

  it("builds a history strip with rest days marked separately", () => {
    const h = habit({ frequency: "weekly", target_days: [1, 3, 5], start_date: "2026-12-01" });
    const cells = buildHabitHistory(h, [log("2026-12-25")], "2026-12-26", 7);
    expect(cells.map((cell) => cell.date)).toEqual([
      "2026-12-20",
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
    ]);
    expect(cells.filter((cell) => cell.scheduled).map((cell) => cell.date)).toEqual([
      "2026-12-21",
      "2026-12-23",
      "2026-12-25",
    ]);
    expect(cells.find((cell) => cell.date === "2026-12-25")?.completed).toBe(true);
    expect(cells.find((cell) => cell.date === "2026-12-26")?.scheduled).toBe(false);
  });
});
