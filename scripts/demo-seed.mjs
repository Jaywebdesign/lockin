/**
 * Creates (or recreates) a populated demo account for exploring the UI:
 *
 *   email:    demo@lockin.test
 *   password: LockIn-Demo-2026!
 *
 * Run with: node scripts/demo-seed.mjs
 * Remove with: node scripts/demo-remove.mjs
 */
import crypto from "node:crypto";

import { connectDb } from "./db.mjs";

const EMAIL = "demo@lockin.test";
const PASSWORD = "LockIn-Demo-2026!";
const TIMEZONE = "Africa/Lagos";

function dateInTimezone(offsetDays = 0) {
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const shift = (date, days) => {
    const [y, m, d] = date.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + days));
    return dt.toISOString().slice(0, 10);
  };
  return shift(today, offsetDays);
}

function isoWeekday(date) {
  const [y, m, d] = date.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day === 0 ? 7 : day;
}

const userId = crypto.randomUUID();
const today = dateInTimezone(0);
const d = (n) => dateInTimezone(n);

const { client } = await connectDb({ quiet: true });

try {
  await client.query("begin");

  await client.query("delete from auth.users where email = $1", [EMAIL]);

  await client.query(
    `insert into auth.users (
       instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
       raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
       confirmation_token, recovery_token, email_change_token_new, email_change
     ) values (
       '00000000-0000-0000-0000-000000000000', $1, 'authenticated', 'authenticated', $2,
       extensions.crypt($3, extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}',
       jsonb_build_object('full_name', 'Ada Demo'::text), now(), now(),
       '', '', '', ''
     )`,
    [userId, EMAIL, PASSWORD],
  );
  await client.query(
    `insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
     values (gen_random_uuid(), $1::text, $2::uuid, jsonb_build_object('sub', $1::text, 'email', $3::text, 'email_verified', true), 'email', now(), now(), now())`,
    [userId, userId, EMAIL],
  );

  await client.query(
    `update public.profiles
        set full_name = 'Ada Demo',
            timezone = $2,
            focus_areas = '["career","health","learning"]'::jsonb,
            daily_planning_time = '08:30',
            weekly_review_day = 7,
            weekly_review_time = '18:00',
            onboarding_completed_at = now()
      where id = $1`,
    [userId, TIMEZONE],
  );

  const insertGoal = async (goal) => {
    const res = await client.query(
      `insert into public.goals
         (user_id, title, description, start_date, target_date, status, completed_at)
       values ($1, $2, $3, $4, $5, $6, $7)
       returning id`,
      [
        userId,
        goal.title,
        goal.description,
        d(goal.start),
        d(goal.target),
        goal.status ?? "active",
        goal.completed_at ? d(goal.completed_at) : null,
      ],
    );
    return res.rows[0].id;
  };

  const insertMilestones = async (goalId, milestones) => {
    const ids = [];
    for (const [index, milestone] of milestones.entries()) {
      const res = await client.query(
        `insert into public.milestones
           (goal_id, user_id, title, due_date, status, position, completed_at)
         values ($1, $2, $3, $4, $5, $6, $7)
         returning id`,
        [
          goalId,
          userId,
          milestone.title,
          milestone.due === undefined ? null : d(milestone.due),
          milestone.status ?? "pending",
          index,
          milestone.status === "completed" ? new Date() : null,
        ],
      );
      ids.push(res.rows[0].id);
    }
    return ids;
  };

  const insertTask = async (task) => {
    await client.query(
      `insert into public.tasks
         (user_id, goal_id, milestone_id, title, description, due_date, due_time, priority, status, completed_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        userId,
        task.goalId ?? null,
        task.milestoneId ?? null,
        task.title,
        task.description ?? null,
        task.due === undefined ? null : d(task.due),
        task.time ?? null,
        task.priority ?? "medium",
        task.done ? "completed" : "pending",
        task.done ? new Date() : null,
      ],
    );
  };

  // ---- Goals, milestones, and linked tasks --------------------------------
  const portfolio = await insertGoal({
    title: "Ship the portfolio redesign",
    description:
      "Rebuild my portfolio around three deep case studies so the work speaks for itself.",
    start: -14,
    target: 21,
  });
  const [auditMs, layoutMs, publishMs] = await insertMilestones(portfolio, [
    { title: "Audit current case studies", due: -7, status: "completed" },
    { title: "Design new homepage layout", due: 4, status: "in_progress" },
    { title: "Publish final case studies", due: 14, status: "pending" },
  ]);
  await insertTask({
    goalId: portfolio,
    milestoneId: auditMs,
    title: "Outline the portfolio case study",
    due: 0,
    time: "09:00",
    priority: "high",
  });
  await insertTask({
    goalId: portfolio,
    milestoneId: layoutMs,
    title: "Draft milestone: first mockup",
    due: 0,
    time: "13:30",
    priority: "medium",
  });
  await insertTask({
    goalId: portfolio,
    milestoneId: auditMs,
    title: "Finish content audit",
    description: "The last case study still needs an outcome paragraph.",
    due: -2,
    priority: "high",
  });
  await insertTask({
    goalId: portfolio,
    milestoneId: layoutMs,
    title: "Collect feedback from 3 peers",
    due: 2,
    priority: "medium",
  });
  await insertTask({
    goalId: portfolio,
    title: "Polish mobile breakpoints",
    due: 5,
    priority: "low",
  });
  await insertTask({
    goalId: portfolio,
    milestoneId: publishMs,
    title: "Set up analytics for launch",
    due: 7,
    priority: "medium",
  });

  const run5k = await insertGoal({
    title: "Run a 5k under 30 minutes",
    description:
      "Build a steady running habit three times a week and finish a 5k comfortably under 30 minutes.",
    start: -30,
    target: 45,
  });
  const [week4Ms, run5kMs] = await insertMilestones(run5k, [
    { title: "Complete week 4 of training", due: -2, status: "completed" },
    { title: "Run 5k without walking", due: 20, status: "pending" },
  ]);
  await insertTask({
    goalId: run5k,
    title: "Couch to 5k — week 4 run",
    due: -2,
    priority: "low",
    done: true,
  });
  await insertTask({
    goalId: run5k,
    milestoneId: run5kMs,
    title: "Tempo run — 25 minutes",
    due: 1,
    priority: "medium",
  });
  await insertTask({
    goalId: run5k,
    milestoneId: week4Ms,
    title: "Plan weekend long run route",
    due: 3,
    priority: "low",
  });

  const reading = await insertGoal({
    title: "Read 12 books this year",
    description: "One book at a time, twenty pages a day.",
    start: -60,
    target: 120,
  });
  await insertMilestones(reading, [
    { title: "Finish “Atomic Habits”", due: 6, status: "in_progress" },
  ]);
  await insertTask({
    goalId: reading,
    title: "Read 20 pages before bed",
    due: 0,
    time: "21:30",
    priority: "low",
  });

  const planning = await insertGoal({
    title: "Set up my weekly planning system",
    description: "A simple Sunday ritual to review the week and choose what matters next.",
    start: -45,
    target: -10,
    status: "completed",
    completed_at: -10,
  });
  await insertMilestones(planning, [
    { title: "Choose a weekly review ritual", due: -12, status: "completed" },
  ]);
  await insertTask({
    goalId: planning,
    title: "Pick a planner template",
    due: -30,
    priority: "low",
    done: true,
  });

  // ---- Standalone tasks ---------------------------------------------------
  const bill = (
    await client.query(
      `insert into public.tasks (user_id, title, due_date, priority, status)
       values ($1, 'Pay electricity bill', $2, 'high', 'pending') returning id`,
      [userId, d(0)],
    )
  ).rows[0].id;
  await insertTask({
    title: "Renew domain name",
    description: "Expires soon — auto-renew is off.",
    due: -1,
    priority: "high",
  });
  await insertTask({ title: "Book dentist appointment", due: 10, priority: "low" });
  await insertTask({
    title: "Reply to Alex about weekend plans",
    due: 0,
    priority: "medium",
    done: true,
  });
  await insertTask({
    title: "Try the new coffee place",
    due: -3,
    priority: "low",
    done: true,
  });

  // ---- Habits + check-in history -----------------------------------------
  const insertHabit = async (habit) => {
    const res = await client.query(
      `insert into public.habits
         (user_id, title, description, frequency, target_days, reminder_time, start_date, is_active)
       values ($1, $2, $3, $4, $5::jsonb, $6, $7, $8)
       returning id`,
      [
        userId,
        habit.title,
        habit.description ?? null,
        habit.frequency,
        JSON.stringify(habit.target_days),
        habit.reminder_time ?? null,
        d(habit.start),
        habit.is_active ?? true,
      ],
    );
    return res.rows[0].id;
  };

  const insertLogs = async (habitId, dates) => {
    for (const date of dates) {
      await client.query(
        `insert into public.habit_logs (habit_id, user_id, completion_date)
         values ($1, $2, $3)
         on conflict do nothing`,
        [habitId, userId, d(date)],
      );
    }
  };

  const stretch = await insertHabit({
    title: "Morning stretch — 10 minutes",
    description: "Loosen up before the day starts.",
    frequency: "daily",
    target_days: [1, 2, 3, 4, 5, 6, 7],
    reminder_time: "07:30",
    start: -20,
  });
  await insertLogs(stretch, [
    0, -1, -2, -3, -4, -5, -7, -8, -10, -12, -13, -15, -16, -18,
  ]);

  const deepWork = await insertHabit({
    title: "Deep work block — 90 minutes",
    description: "Phone in another room, one meaningful task only.",
    frequency: "weekly",
    target_days: [1, 2, 3, 4, 5],
    reminder_time: "09:00",
    start: -30,
  });
  const workdayLogs = [];
  for (let offset = 1; workdayLogs.length < 9 && offset < 25; offset += 1) {
    const date = d(-offset);
    if (isoWeekday(date) <= 5) workdayLogs.push(-offset);
  }
  await insertLogs(deepWork, workdayLogs);

  const water = await insertHabit({
    title: "Drink 2L of water",
    frequency: "daily",
    target_days: [1, 2, 3, 4, 5, 6, 7],
    reminder_time: "12:00",
    start: -14,
  });
  await insertLogs(water, [-1, -2, -4, -5, -6, -8, -9, -11, -13]);

  const weeklyReviewHabit = await insertHabit({
    title: "Weekly planning session",
    description: "25 minutes with tea, the calendar, and next week's priorities.",
    frequency: "weekly",
    target_days: [7],
    reminder_time: "17:00",
    start: -28,
  });
  const sundays = [];
  for (let offset = 0; sundays.length < 4 && offset < 40; offset += 1) {
    const date = d(-offset);
    if (offset > 0 && isoWeekday(date) === 7) sundays.push(-offset);
  }
  await insertLogs(weeklyReviewHabit, sundays);

  const noPhone = await insertHabit({
    title: "No phone after 10pm",
    frequency: "daily",
    target_days: [1, 2, 3, 4, 5, 6, 7],
    reminder_time: "22:00",
    start: -30,
    is_active: false,
  });
  await insertLogs(noPhone, [-2, -3, -4, -5]);

  // ---- Weekly reviews -----------------------------------------------------
  const weekShift = (weeks) => {
    const base = dateInTimezone(0);
    const monday = new Date(Date.parse(`${base}T00:00:00Z`) - ((isoWeekday(base) - 1) + weeks * 7) * 86400000);
    return monday.toISOString().slice(0, 10);
  };

  await client.query(
    `insert into public.weekly_reviews (user_id, week_start, accomplishments, challenges, improvements)
     values
       ($1, $2, $3, $4, $5),
       ($1, $6, $7, $8, $9),
       ($1, $10, $11, $12, $13)`,
    [
      userId,
      weekShift(0),
      "Finished the case-study audit and outlined the new homepage.",
      "Mid-week got busy and the overdue content task slipped.",
      "Block 90 minutes of deep work on Tuesday mornings.",
      weekShift(1),
      "Completed week 4 of the running plan and hit all my deep work blocks.",
      "Late nights pushed the bedtime reading habit out.",
      "Keep the phone out of the bedroom so reading actually happens.",
      weekShift(2),
      "Set up the weekly planning ritual and cleared the backlog.",
      "Too many low-priority tasks crept onto the list.",
      "Cap the daily list at three priorities.",
    ],
  );

  // ---- In-app notifications ----------------------------------------------
  const overdueTask = await client.query(
    "select id from public.tasks where user_id = $1 and title = 'Finish content audit'",
    [userId],
  );
  await client.query(
    `insert into public.notifications
       (user_id, title, message, type, status, sent_at, read_at, related_task_id, related_goal_id)
     values
       ($1, 'Task overdue', '“Finish content audit” was due 2 days ago.', 'task', 'sent', now() - interval '2 days', null, $2, $3),
       ($1, 'Due today', '“Pay electricity bill” is due today.', 'task', 'sent', now() - interval '3 hours', null, $4, null),
       ($1, 'Habit reminder', '“Morning stretch — 10 minutes” is scheduled for 07:30 today.', 'habit', 'sent', now() - interval '5 hours', null, null, null),
       ($1, 'Welcome to LockIn', 'Your workspace is ready. Start with one goal and one habit.', 'system', 'sent', now() - interval '14 days', now() - interval '13 days', null, null)`,
    [
      userId,
      overdueTask.rows[0].id,
      portfolio,
      bill,
    ],
  );

  await client.query("commit");
  console.log("Demo account ready:");
  console.log(`  email:    ${EMAIL}`);
  console.log(`  password: ${PASSWORD}`);
  console.log(`  today:    ${today} (${TIMEZONE})`);
} catch (error) {
  await client.query("rollback").catch(() => {});
  console.error("Demo seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
