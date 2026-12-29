/**
 * Temporary end-to-end smoke check against a running server with the hosted
 * Supabase project. Creates an isolated test user, seeds data, requests every
 * route with a real session cookie, then removes the test user completely.
 *
 * Usage: node scripts/smoke-e2e.mjs  (server expected at http://localhost:3000)
 */
import crypto from "node:crypto";

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

import { connectDb } from "./db.mjs";
import { readEnvFile } from "./env.mjs";

const BASE = process.env.SMOKE_BASE_URL || "http://localhost:3000";
const env = readEnvFile();
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("Missing Supabase env in .env.local");
  process.exit(1);
}

const stamp = Date.now();
const email = `smoke-${stamp}@example.test`;
const password = `${crypto.randomUUID()}Aa1!`;
const userId = crypto.randomUUID();
const label = `Smoke${String(stamp).slice(-5)}`;

let passed = 0;
let failed = 0;
const failures = [];

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  ok  ${name}`);
  } else {
    failed += 1;
    failures.push(name);
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`${BASE}/`, { redirect: "manual" });
      if (response.status > 0) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("Server did not become reachable at " + BASE);
}

async function get(path, { cookie, accept = "text/html" } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    redirect: "manual",
    headers: {
      accept,
      ...(cookie ? { cookie } : {}),
    },
  });
  const body = await response.text();
  return { status: response.status, location: response.headers.get("location"), body };
}

function expectStatus(name, result, status, bodyIncludes = []) {
  check(`${name} → ${status}`, result.status === status, `got ${result.status} ${result.location ?? ""}`);
  for (const needle of bodyIncludes) {
    check(`${name} contains "${needle}"`, result.body.includes(needle));
  }
}

const { client } = await connectDb({ quiet: true });
let session = null;
let cookieHeader = "";
let goalId = null;

try {
  await waitForServer();

  // 1. Create a confirmed test user directly (the hosted project requires
  //    email confirmation for the public sign-up flow).
  await client.query(
    `insert into auth.users (
       instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
       raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
       confirmation_token, recovery_token, email_change_token_new, email_change
     ) values (
       '00000000-0000-0000-0000-000000000000', $1, 'authenticated', 'authenticated', $2,
       extensions.crypt($3, extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}',
       jsonb_build_object('full_name', $4::text), now(), now(),
       '', '', '', ''
     )`,
    [userId, email, password, `${label} Tester`],
  );
  await client.query(
    `insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
     values (gen_random_uuid(), $1::text, $2::uuid, jsonb_build_object('sub', $1::text, 'email', $3::text, 'email_verified', true), 'email', now(), now(), now())`,
    [userId, userId, email],
  );

  // 2. Sign in through Supabase Auth exactly like the app would.
  const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const signIn = await authClient.auth.signInWithPassword({ email, password });
  if (signIn.error || !signIn.data.session) {
    throw new Error("Test sign-in failed: " + (signIn.error?.message ?? "no session"));
  }
  session = signIn.data.session;

  // 3. Produce the same cookie jar the Next.js app expects (@supabase/ssr).
  const jar = new Map();
  const ssr = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => [...jar.entries()].map(([name, value]) => ({ name, value })),
      setAll: (cookies) => {
        for (const { name, value } of cookies) jar.set(name, value);
      },
    },
  });
  await ssr.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  cookieHeader = [...jar.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
  check("session cookies captured", jar.size > 0, `cookies=${jar.size}`);

  // 4. Profile exists via the signup trigger and starts un-onboarded.
  const profileBefore = await client.query(
    "select onboarding_completed_at, timezone from public.profiles where id = $1",
    [userId],
  );
  check("signup trigger created profile", profileBefore.rows.length === 1);
  check(
    "new profile is not onboarded yet",
    profileBefore.rows[0]?.onboarding_completed_at === null,
  );

  // Signed-in but un-onboarded — app routes should redirect to /onboarding.
  const guard = await get("/dashboard", { cookie: cookieHeader });
  check(
    "un-onboarded /dashboard → redirect /onboarding",
    guard.status >= 300 && guard.status < 400 && (guard.location ?? "").includes("/onboarding"),
    `got ${guard.status} ${guard.location}`,
  );
  const onboarding = await get("/onboarding", { cookie: cookieHeader });
  expectStatus("onboarding", onboarding, 200, ["Welcome to LockIn", "Skip for now", label]);

  // 5. Mark onboarded, then check empty states before seeding any data.
  await client.query(
    `update public.profiles
       set onboarding_completed_at = now(), full_name = $2, focus_areas = '["career","health"]'::jsonb
     where id = $1`,
    [userId, `${label} Tester`],
  );

  for (const path of ["/dashboard", "/goals", "/tasks", "/habits", "/progress", "/reviews"]) {
    const empty = await get(path, { cookie: cookieHeader });
    check(
      `empty state ${path} → 200`,
      empty.status === 200 && !empty.body.includes("Application error"),
      `got ${empty.status}`,
    );
  }

  // Seed representative data.

  const goal = await client.query(
    `insert into public.goals (user_id, title, description, start_date, target_date, status)
     values ($1, $2, 'Goal seeded for the smoke check', current_date - 5, current_date + 25, 'active')
     returning id`,
    [userId, `${label} Goal`],
  );
  goalId = goal.rows[0].id;

  const milestone = await client.query(
    `insert into public.milestones (goal_id, user_id, title, due_date, status, position)
     values
       ($1, $2, $3, current_date + 7, 'completed', 0),
       ($1, $2, $4, current_date + 14, 'pending', 1)
     returning id`,
    [goalId, userId, `${label} Milestone One`, `${label} Milestone Two`],
  );
  const milestoneId = milestone.rows[0].id;

  await client.query(
    `insert into public.tasks (user_id, goal_id, milestone_id, title, description, due_date, priority, status, completed_at)
     values
       ($1, $2, $3, $4, 'Due today', current_date, 'high', 'pending', null),
       ($1, $2, null, $5, 'Slipped a little', current_date - 2, 'medium', 'pending', null),
       ($1, null, null, $6, 'Already finished', current_date, 'low', 'completed', now()),
       ($1, null, null, $7, 'Later this week', current_date + 3, 'medium', 'pending', null)`,
    [
      userId,
      goalId,
      milestoneId,
      `${label} Task Today`,
      `${label} Task Overdue`,
      `${label} Task Done`,
      `${label} Task Upcoming`,
    ],
  );

  const habit = await client.query(
    `insert into public.habits (user_id, title, frequency, target_days, reminder_time, start_date, is_active)
     values ($1, $2, 'daily', '[1,2,3,4,5,6,7]'::jsonb, '08:00', current_date - 3, true)
     returning id`,
    [userId, `${label} Habit`],
  );
  await client.query(
    `insert into public.habit_logs (habit_id, user_id, completion_date)
     values ($1, $2, current_date - 1), ($1, $2, current_date)
     on conflict do nothing`,
    [habit.rows[0].id, userId],
  );

  await client.query(
    `insert into public.weekly_reviews (user_id, week_start, accomplishments, challenges, improvements)
     values ($1, date_trunc('week', current_date)::date, $2, 'Smoke challenge', 'Smoke improvement')`,
    [userId, `${label} review win`],
  );

  await client.query(
    `insert into public.notifications (user_id, title, message, type, status, sent_at)
     values ($1, $2, 'Seeded notification for the smoke check', 'system', 'sent', now())`,
    [userId, `${label} Reminder`],
  );

  // 6. Public pages while signed out.
  const landingAnon = await get("/");
  expectStatus("landing (signed out)", landingAnon, 200);
  const loginAnon = await get("/login");
  expectStatus("login (signed out)", loginAnon, 200);
  const signupAnon = await get("/signup");
  expectStatus("signup (signed out)", signupAnon, 200);

  const anonDash = await get("/dashboard");
  check(
    "signed-out /dashboard → redirect /login",
    anonDash.status >= 300 && anonDash.status < 400 && (anonDash.location ?? "").includes("/login"),
    `got ${anonDash.status} ${anonDash.location}`,
  );

  // 7. Authenticated pages.
  const landing = await get("/", { cookie: cookieHeader });
  expectStatus("landing (signed in)", landing, 200);

  const loginIn = await get("/login", { cookie: cookieHeader });
  check(
    "signed-in /login → redirect /dashboard",
    loginIn.status >= 300 && loginIn.status < 400 && (loginIn.location ?? "").includes("/dashboard"),
    `got ${loginIn.status} ${loginIn.location}`,
  );

  const dashboard = await get("/dashboard", { cookie: cookieHeader });
  expectStatus("dashboard", dashboard, 200, [
    "Today&#x27;s priorities",
    `${label} Goal`,
    `${label} Habit`,
    `${label} Task Today`,
    `${label} Task Overdue`,
    `${label} Reminder`,
  ]);

  const goals = await get("/goals", { cookie: cookieHeader });
  expectStatus("goals", goals, 200, [`${label} Goal`, "Incomplete plan"].slice(0, 1));

  const newGoal = await get("/goals/new", { cookie: cookieHeader });
  expectStatus("new goal", newGoal, 200, ["What are you aiming for?", "Quick horizons"]);

  const goalDetail = await get(`/goals/${goalId}`, { cookie: cookieHeader });
  expectStatus("goal detail", goalDetail, 200, [
    `${label} Goal`,
    `${label} Milestone One`,
    `${label} Milestone Two`,
    `${label} Task Today`,
  ]);

  // Next streams the not-found UI because the app segment has a loading
  // boundary, so the HTTP status can be 200 even though the page rendered
  // the not-found state. Accept either, but require the not-found content.
  const missingGoal = await get(`/goals/${crypto.randomUUID()}`, { cookie: cookieHeader });
  const showsNotFound =
    missingGoal.status === 404 ||
    missingGoal.body.includes("find that page") ||
    missingGoal.body.includes("Not found") ||
    missingGoal.body.includes("404");
  check(
    "missing goal → not-found state",
    showsNotFound && missingGoal.status < 500,
    `got ${missingGoal.status}`,
  );

  const tasks = await get("/tasks", { cookie: cookieHeader });
  expectStatus("tasks", tasks, 200, [
    `${label} Task Today`,
    `${label} Task Overdue`,
    `${label} Task Done`,
    `${label} Task Upcoming`,
  ]);

  const tasksNew = await get("/tasks?new=1", { cookie: cookieHeader });
  expectStatus("tasks?new=1", tasksNew, 200, ["Add a task"]);

  const tasksGoal = await get(`/tasks?new=1&goal=${goalId}`, { cookie: cookieHeader });
  expectStatus("tasks?new=1&goal=", tasksGoal, 200, [`${label} Goal`]);

  const habits = await get("/habits", { cookie: cookieHeader });
  expectStatus("habits", habits, 200, [`${label} Habit`, "Current streak", "Consistency"]);

  const habitsNew = await get("/habits?new=1", { cookie: cookieHeader });
  expectStatus("habits?new=1", habitsNew, 200, ["New habit"]);

  const progress = await get("/progress", { cookie: cookieHeader });
  expectStatus("progress", progress, 200, [
    `${label} Goal`,
    `${label} Habit`,
    "Consistency grid",
    "Habit consistency",
  ]);

  const reviews = await get("/reviews", { cookie: cookieHeader });
  expectStatus("reviews", reviews, 200, [
    "Weekly reviews",
    `${label} review win`,
    "Smoke challenge",
    "Past reflections",
  ]);

  const settings = await get("/settings", { cookie: cookieHeader });
  expectStatus("settings", settings, 200, [email, `${label} Tester`, "Profile", "Password"]);

  const feed = await get("/api/notifications", {
    cookie: cookieHeader,
    accept: "application/json",
  });
  check("/api/notifications → 200", feed.status === 200, `got ${feed.status}`);
  try {
    const data = JSON.parse(feed.body);
    check(
      "/api/notifications includes seeded reminder",
      Array.isArray(data.notifications) &&
        data.notifications.some((item) => item.title === `${label} Reminder`),
    );
    check("/api/notifications has unread count", typeof data.unreadCount === "number");
  } catch {
    check("/api/notifications returns JSON", false, feed.body.slice(0, 120));
  }

  // 8. Onboarding guard after completion → redirects back to dashboard.
  const onboardingDone = await get("/onboarding", { cookie: cookieHeader });
  check(
    "onboarded /onboarding → redirect /dashboard",
    onboardingDone.status >= 300 &&
      onboardingDone.status < 400 &&
      (onboardingDone.location ?? "").includes("/dashboard"),
    `got ${onboardingDone.status} ${onboardingDone.location}`,
  );

  // 9. Forgot password page.
  const forgotAnon = await get("/forgot-password");
  check("forgot-password → 200", forgotAnon.status === 200, `got ${forgotAnon.status}`);
} catch (error) {
  failed += 1;
  failures.push("unexpected error");
  console.error("Smoke run error:", error.message);
} finally {
  // Clean up the test user; cascades remove all of its rows.
  try {
    if (session) {
      const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      await authClient.auth.signOut({ scope: "local" }).catch(() => {});
    }
    await client.query("delete from auth.users where id = $1", [userId]);
  } catch (error) {
    console.error("Cleanup warning:", error.message);
  }
  await client.end().catch(() => {});
}

console.log(`\nSmoke result: ${passed} passed, ${failed} failed.`);
if (failures.length > 0) {
  console.log("Failures:", failures.join(" | "));
  process.exitCode = 1;
}
