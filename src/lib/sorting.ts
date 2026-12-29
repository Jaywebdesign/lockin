import type { GoalStatus, Milestone } from "@/types/domain";

const GOAL_STATUS_ORDER: Record<GoalStatus, number> = {
  active: 0,
  paused: 1,
  completed: 2,
  archived: 3,
};

/**
 * Display order for goals: active first, then paused, completed, archived.
 * Within a status, sooner target dates come first for active/paused goals,
 * while finished/archived goals show the most recent first.
 */
export function sortGoalsForDisplay<T extends { status: GoalStatus; target_date: string; created_at: string }>(
  goals: T[],
): T[] {
  return [...goals].sort((a, b) => {
    const rank = GOAL_STATUS_ORDER[a.status] - GOAL_STATUS_ORDER[b.status];
    if (rank !== 0) return rank;

    if (a.status === "active" || a.status === "paused") {
      const byTarget = a.target_date.localeCompare(b.target_date);
      if (byTarget !== 0) return byTarget;
    } else {
      const byTarget = b.target_date.localeCompare(a.target_date);
      if (byTarget !== 0) return byTarget;
    }

    return b.created_at.localeCompare(a.created_at);
  });
}

/** Milestones in their user-defined order. */
export function sortMilestones<T extends Pick<Milestone, "position" | "created_at">>(milestones: T[]): T[] {
  return [...milestones].sort(
    (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at),
  );
}
