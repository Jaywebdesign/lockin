# LOCKIN — Product Requirements Document & Technical Product Requirements Document

**Document version:** 1.0  
**Status:** Initial product specification  
**Product type:** Responsive web application  
**Initial market:** Nigeria, with global accessibility  
**Working tagline:** Set goals. Build routines. Stay accountable.  
**Working product name:** LockIn (subject to naming and trademark validation)

---

# Part I — Product Requirements Document (PRD)

## 1. Product Overview

LockIn is a personal productivity and accountability platform that helps individuals convert longer-term goals into structured milestones, actionable daily tasks, and repeatable habits.

Unlike conventional to-do list applications, LockIn connects everyday activities to larger personal objectives. It gives users visibility into their progress, helps them maintain consistency, and reminds them of the commitments they have made.

The product is designed around a simple premise: people often know what they want to achieve but struggle to translate that ambition into a realistic plan and follow through consistently.

## 2. Problem Statement

Many people struggle to achieve personal and professional goals because:

- They set goals without defining actionable steps.
- They struggle to maintain consistent daily routines.
- They forget important tasks and deadlines.
- They lose track of their progress over time.
- They do not regularly evaluate their performance or adjust their plans.
- Their task lists and habit trackers are disconnected from their longer-term goals.

**Product opportunity:** Build a single platform that connects goal setting, milestone planning, task execution, habit formation, reminders, and progress reflection.

## 3. Product Vision

To become a reliable personal execution system that helps individuals turn their ambitions into measurable progress through intentional planning, consistent action, and accountability.

## 4. Product Principles

1. **Clarity:** Users should always understand what they are working towards and what matters next.
2. **Consistency:** Users should know what they need to do today, not just what they hope to accomplish someday.
3. **Accountability:** Users should be able to see whether their actions are moving them closer to their goals.
4. **Practicality:** Planning should be simple enough that users spend more time doing the work than managing the application.
5. **User control:** Users own their goals, milestones, schedules, and decisions. Suggestions should support their judgement rather than make promises on their behalf.

## 5. Target Audience

### 5.1 Primary audience

- University students and recent graduates.
- Freelancers and independent professionals.
- Young entrepreneurs and business owners.
- Creatives and technology professionals.
- Individuals pursuing personal development.

### 5.2 Secondary audience

- Remote workers.
- Professionals managing multiple responsibilities.
- Individuals building new habits and routines.

### 5.3 Initial ideal user

A motivated individual who has one or more personal or professional goals, wants help breaking them into manageable actions, and needs a simple system to keep track of daily execution.

## 6. Jobs to Be Done

When I have an important goal, I want to break it into milestones and smaller actions so that I know what to do next.

When I have several responsibilities, I want to see my priorities for today so that I can focus instead of feeling overwhelmed.

When I am trying to build a routine, I want to record my habit check-ins and see my consistency so that I can understand whether I am following through.

When I fall behind, I want to identify missed tasks and review what happened so that I can adjust my plan rather than abandon the goal.

## 7. Product Goals

1. Help users establish measurable short-term goals.
2. Help users break goals into manageable milestones.
3. Encourage daily task completion.
4. Help users develop consistent habits.
5. Provide visibility into personal productivity and progress.
6. Encourage regular reflection and accountability.
7. Validate demand for a focused goal-execution product before investing in advanced features.

## 8. Core Product Experience

The product connects five levels of execution:

1. **Goal:** The outcome a user wants to achieve.
2. **Milestone:** A meaningful checkpoint on the way to the goal.
3. **Task:** A specific action that can be completed.
4. **Habit:** A repeatable behaviour that supports ongoing progress.
5. **Review:** A periodic reflection on results, obstacles, and next steps.

Example:

- Goal: Launch a first SaaS product within 90 days.
- Milestone 1: Research and validate the idea.
- Milestone 2: Design and develop the MVP.
- Milestone 3: Launch and acquire the first users.
- Tasks: Interview five potential users, map the main user flow, build the registration flow, test the product, and publish the launch page.
- Supporting habit: Spend 60 minutes on product development each weekday.
- Review: Record what was completed, what was difficult, and what should change next week.

## 9. Core Product Modules

### 9.1 Authentication and onboarding

Users should be able to:

- Register for an account.
- Log in and log out.
- Recover a forgotten password.
- Set up a basic profile.
- Select or confirm their timezone.
- Complete a short onboarding flow about their focus areas and productivity preferences.

Onboarding should be short and skippable where possible. Users should reach the dashboard quickly.

### 9.2 Today Dashboard

The dashboard is the user's daily command centre. It should display:

- A personalized greeting and current date.
- Today's task list.
- Daily task completion percentage.
- Overdue tasks and upcoming deadlines.
- Active goals and their progress summaries.
- Today's habit checklist.
- Current habit streaks or consistency indicators.
- Quick actions to add a task, goal, or habit.
- A clear empty state for users who have not created any data yet.

The dashboard should answer five questions:

- What am I trying to achieve?
- What should I be doing today?
- What have I completed?
- What am I falling behind on?
- Am I making progress?

### 9.3 Goal Management

Users should be able to:

- Create a goal with a title and description.
- Select a duration of 30, 60, or 90 days, or specify custom dates.
- Set a start date and target completion date.
- Define milestones for the goal.
- Link tasks to the goal and its milestones.
- View goal progress and upcoming milestones.
- Edit, pause, complete, or archive a goal.

Goal states:

- Active
- Paused
- Completed
- Archived

The application should not imply that a goal is progressing when it has no defined milestones or measurable activity. In that case, show an incomplete-plan or setup prompt.

### 9.4 Milestone Management

Users should be able to:

- Create milestones under a goal.
- Add a title, description, and due date.
- Reorder milestones.
- View tasks associated with each milestone.
- Mark a milestone complete when its requirements are met.

Milestones should provide meaningful checkpoints rather than simply divide a goal into arbitrary calendar periods.

### 9.5 Task Management

Users should be able to:

- Create, edit, and delete tasks.
- Add a task description.
- Set a due date.
- Set a priority: Low, Medium, or High.
- Optionally link a task to a goal and milestone.
- Mark a task as completed.
- View tasks by date and status.
- Identify overdue and upcoming tasks.

Task states for the MVP:

- Pending
- Completed

A future release may introduce additional states such as In Progress, Deferred, or Cancelled.

### 9.6 Habit Tracking

Users should be able to:

- Create a custom habit.
- Add an optional description.
- Choose daily or selected weekly frequencies.
- Select the days on which a habit should occur.
- Record a check-in when the habit is completed.
- View habit completion history.
- View current and longest streaks.
- View consistency percentages.
- Pause or deactivate a habit.

Habit tracking should avoid penalising users for days on which a habit was not scheduled.

### 9.7 Reminders and Notifications

Users should be able to:

- Set reminders for tasks.
- Set preferred reminder times for habits.
- Receive upcoming deadline alerts.
- Configure a daily planning reminder.
- Configure a weekly review reminder.
- View and dismiss in-app notifications.

MVP priority:

- In-app notification centre.
- Overdue task indicators.
- Reminder preferences and scheduled reminder records.
- Basic scheduled email reminders where implementation time permits.

Browser push notifications and WhatsApp reminders are later-release capabilities. Reliable reminders must be sent by a backend scheduler, not only by timers running in an open browser tab.

### 9.8 Progress and Accountability

Users should be able to:

- View daily task completion statistics.
- View weekly task completion summaries.
- Track milestone completion.
- Review habit consistency.
- Identify missed and overdue tasks.
- Complete a weekly reflection.

Suggested weekly reflection prompts:

- What did you accomplish this week?
- What did you struggle with?
- What needs to change next week?
- What is your biggest priority going forward?

## 10. User Journey

### 10.1 First-time user journey

1. User visits the landing page.
2. User creates an account or signs in.
3. User completes a short onboarding flow.
4. User creates their first goal.
5. User optionally adds milestones.
6. User creates tasks connected to the goal.
7. User creates one or more supporting habits.
8. User lands on the dashboard and sees what to do today.

### 10.2 Returning user journey

1. User signs in.
2. Dashboard shows today's tasks, habits, and goal summaries.
3. User completes tasks and habit check-ins.
4. Progress indicators update.
5. User reviews upcoming or overdue work.
6. User completes a weekly review when prompted.

## 11. MVP Scope and Prioritisation

### P0 — Required for first release

- User registration and authentication.
- Basic onboarding and timezone handling.
- Dashboard.
- Goal creation and management.
- Milestone creation and management.
- Task creation and management.
- Habit creation and daily/weekly check-ins.
- Task completion tracking.
- Basic goal, task, and habit progress calculations.
- Overdue task indicators.
- Basic in-app notifications or reminder indicators.
- Responsive mobile and desktop interface.
- User data isolation and access control.

### P1 — Include if time allows or in the next iteration

- Scheduled email reminders.
- Weekly review forms.
- Habit streak visualisation.
- Calendar view.
- Expanded progress charts.
- Notification preferences.
- Exportable progress summaries.

### P2 — Future releases

- AI-assisted goal planning and breakdown.
- Automatic task suggestions.
- Smart productivity insights.
- Calendar integrations.
- WhatsApp reminders.
- Accountability partners.
- Shared goals and collaborative planning.
- Gamification and achievements.
- Native mobile applications.
- Subscription billing and advanced Pro features.

## 12. Out of Scope for the 48-Hour MVP

To protect the build timeline, the following should not be part of the first implementation:

- AI-generated plans.
- Social feeds or public profiles.
- Team collaboration.
- Complex project management boards.
- Native mobile applications.
- WhatsApp API integration.
- Full calendar synchronisation.
- Payment processing and subscription enforcement.
- Advanced push notification infrastructure.

## 13. Key User Stories

1. As a user, I want to create a 90-day goal so that I can work towards a measurable outcome.
2. As a user, I want to divide my goal into milestones so that I can understand the steps required.
3. As a user, I want to create daily tasks so that I know what to work on.
4. As a user, I want to connect tasks to goals so that my daily actions have a clear purpose.
5. As a user, I want to create recurring habits so that I can build consistency.
6. As a user, I want to receive reminders so that I do not forget important commitments.
7. As a user, I want to track my progress so that I can understand how well I am doing.
8. As a user, I want to review my week so that I can identify areas for improvement.
9. As a user, I want to pause or reschedule a goal so that I can adapt when circumstances change.
10. As a user, I want my data to remain private so that I can safely manage personal commitments.

## 14. Success Metrics

Initial product metrics:

- Number of registered users.
- Percentage of users who create their first goal.
- Percentage of users who create their first task.
- Percentage of users who create their first habit.
- Daily active users.
- Weekly active users.
- Tasks completed per active user.
- Habit check-in frequency.
- Weekly review completion rate.
- Seven-day user retention.
- Thirty-day user retention.

A useful activation definition for early testing is: a new user creates at least one goal and one task within their first session. This should be validated against actual usage data.

## 15. Monetization Strategy

Use a freemium model after validating recurring usage and willingness to pay.

### Free plan — proposed

- Up to 3 active goals.
- Basic task management.
- Up to 5 active habits.
- Basic progress tracking.

### Pro plan — proposed pricing hypothesis

**₦2,000–₦3,500 per month**

Potential benefits:

- Unlimited active goals.
- Unlimited habits.
- Advanced progress analytics.
- Email reminders.
- Weekly and monthly reports.
- Additional planning features.

Pricing is a hypothesis, not a validated market rate. Do not build payment processing into the first 48-hour MVP. Interview and test with users before finalising plan limits and pricing.

## 16. Product Constraints

- The initial version must be achievable within a 48-hour development sprint.
- The application must work well on mobile and desktop.
- The product should have minimal onboarding friction.
- Users should understand the dashboard without training.
- The application must protect user data.
- The initial release should not depend on paid third-party AI services.
- The product should be built in modules so future features can be added without a full rewrite.

## 17. MVP Acceptance Criteria

The MVP is considered launch-ready when:

1. A user can register, log in, and log out.
2. A user can create, edit, pause, complete, and archive goals as applicable.
3. A user can create and manage milestones under a goal.
4. A user can create, edit, complete, and delete tasks.
5. A user can create habits and record check-ins.
6. The dashboard displays accurate task and habit information for the user's local date.
7. Users can identify overdue tasks.
8. Progress indicators update when tasks or milestones are completed.
9. Duplicate habit check-ins for the same habit and date are prevented.
10. Users cannot access another user's records.
11. The application works across common mobile and desktop screen sizes.
12. Loading, empty, and error states are present for essential screens.

## 18. Product Risks and Mitigations

| Risk | Potential impact | Mitigation |
|---|---|---|
| Too many features in the MVP | Missed 48-hour target | Enforce P0 scope and defer P1/P2 features |
| Users create goals but do not return | Low retention | Make the Today dashboard useful and introduce practical reminders |
| Progress metrics feel misleading | Loss of trust | Use transparent, documented calculation rules |
| Reminder delivery is unreliable | Users miss commitments | Use backend scheduling for production reminders |
| Users feel overwhelmed | Poor activation | Keep onboarding short and show only relevant information |
| Low willingness to pay | Weak monetization | Validate pricing with interviews and small paid pilots |

## 19. Product Principle

Every daily action should contribute to a bigger objective. LockIn should not simply help people organise their lives; it should help them follow through.

---

# Part II — Technical Product Requirements Document (TPRD)

## 1. Technical Objective

Build a secure, responsive, maintainable web application that allows authenticated users to manage goals, milestones, tasks, habits, reminders, and productivity records.

The architecture should support future expansion without requiring a complete rebuild, while keeping the initial implementation simple enough for a beginner-friendly 48-hour sprint.

## 2. Recommended Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Framework | Next.js (App Router) | Full-stack React application |
| Language | TypeScript | Type safety |
| Styling | Tailwind CSS | Responsive styling |
| UI components | shadcn/ui | Accessible reusable components |
| Icons | Lucide React | Interface icons |
| Database | Supabase PostgreSQL | Persistent relational data |
| Authentication | Supabase Auth | Account management |
| Backend operations | Next.js Server Actions / Route Handlers | Secure application operations |
| Validation | Zod | Server and form validation |
| Forms | React Hook Form | Form state and validation integration |
| Charts | Recharts | Progress visualisations |
| Date handling | date-fns | Date calculations and formatting |
| Email | Resend (optional) | Transactional and reminder emails |
| Hosting | Vercel | Application deployment |
| Version control | GitHub | Source control |

Use compatible, stable package versions at implementation time. Avoid adding unnecessary libraries during the MVP.

## 3. Application Architecture

### 3.1 Frontend

Responsible for:

- User interface and navigation.
- Forms and client-side input feedback.
- Dashboard rendering.
- Goal, milestone, task, and habit interactions.
- Progress visualisations.
- Responsive layouts.
- Loading, empty, success, and error states.

### 3.2 Backend

Responsible for:

- Authentication and authorisation checks.
- Server-side input validation.
- Database reads and writes.
- Goal, milestone, task, and habit operations.
- Progress calculations.
- Notification scheduling and delivery.

### 3.3 Database

Supabase PostgreSQL stores:

- User profiles.
- Goals.
- Milestones.
- Tasks.
- Habits.
- Habit completion records.
- Notifications.
- Weekly reviews.

### 3.4 High-level architecture

```text
Browser / Mobile Web
        |
        v
Next.js Application (App Router)
        |
        +------ Supabase Auth
        |
        +------ Server Actions / Route Handlers
                         |
                         v
                 Supabase PostgreSQL
                         |
                         v
             Dashboard and Progress Views

Scheduled backend job (later MVP step)
        |
        v
Notification records / Email provider
```

All sensitive writes and ownership checks must be enforced server-side and through database policies. Client-side checks alone are not sufficient.

## 4. Database Design

Use UUID primary keys, `timestamptz` for timestamps, and explicit foreign-key relationships. Apply Row Level Security to every user-owned table.

### 4.1 `profiles`

Stores user-specific information. The profile ID should reference `auth.users.id`.

| Field | Type | Constraints / Description |
|---|---|---|
| id | UUID | Primary key; FK to `auth.users.id` |
| full_name | TEXT | Optional or required according to onboarding design |
| timezone | TEXT | IANA timezone, e.g. `Africa/Lagos` |
| created_at | TIMESTAMPTZ | Default `now()` |
| updated_at | TIMESTAMPTZ | Default `now()`; update on changes |

### 4.2 `goals`

Stores user-created goals.

| Field | Type | Constraints / Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | FK to `profiles.id` / `auth.users.id`; required |
| title | TEXT | Required; sensible maximum length |
| description | TEXT | Optional |
| start_date | DATE | Required |
| target_date | DATE | Required; must be on or after start date |
| status | TEXT | `active`, `paused`, `completed`, `archived` |
| created_at | TIMESTAMPTZ | Default `now()` |
| updated_at | TIMESTAMPTZ | Default `now()` |
| completed_at | TIMESTAMPTZ | Nullable |

### 4.3 `milestones`

Stores checkpoints associated with goals.

| Field | Type | Constraints / Description |
|---|---|---|
| id | UUID | Primary key |
| goal_id | UUID | FK to `goals.id`; required |
| user_id | UUID | Owner ID; required for efficient RLS and filtering |
| title | TEXT | Required |
| description | TEXT | Optional |
| due_date | DATE | Optional |
| status | TEXT | `pending`, `in_progress`, `completed` |
| position | INTEGER | Display order; default 0 |
| created_at | TIMESTAMPTZ | Default `now()` |
| updated_at | TIMESTAMPTZ | Default `now()` |
| completed_at | TIMESTAMPTZ | Nullable |

Ensure the milestone's `user_id` matches the owning goal's user. Enforce this in server logic and, where practical, with database constraints or triggers.

### 4.4 `tasks`

Stores individual actionable tasks.

| Field | Type | Constraints / Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Owner ID; required |
| goal_id | UUID | Optional FK to `goals.id` |
| milestone_id | UUID | Optional FK to `milestones.id` |
| title | TEXT | Required |
| description | TEXT | Optional |
| due_date | DATE | Optional; interpreted in user's timezone for day-based views |
| due_time | TIME | Optional; useful for timed reminders |
| priority | TEXT | `low`, `medium`, `high`; default `medium` |
| status | TEXT | `pending`, `completed`; default `pending` |
| completed_at | TIMESTAMPTZ | Nullable |
| reminder_at | TIMESTAMPTZ | Nullable |
| created_at | TIMESTAMPTZ | Default `now()` |
| updated_at | TIMESTAMPTZ | Default `now()` |

Validate that linked goals and milestones belong to the same user. If a milestone is supplied, confirm that it belongs to the selected goal.

### 4.5 `habits`

Stores recurring user habits.

| Field | Type | Constraints / Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Owner ID; required |
| title | TEXT | Required |
| description | TEXT | Optional |
| frequency | TEXT | `daily` or `weekly` |
| target_days | JSONB | Selected weekdays for weekly schedules; document format |
| reminder_time | TIME | Optional preferred local reminder time |
| start_date | DATE | Required or defaults to current local date |
| is_active | BOOLEAN | Default true |
| created_at | TIMESTAMPTZ | Default `now()` |
| updated_at | TIMESTAMPTZ | Default `now()` |

Recommended `target_days` format: an array of ISO weekday numbers where Monday = 1 and Sunday = 7, e.g. `[1, 2, 3, 4, 5]`. Validate this shape before saving. For daily habits, the array can be empty or ignored.

### 4.6 `habit_logs`

Stores individual habit check-ins.

| Field | Type | Constraints / Description |
|---|---|---|
| id | UUID | Primary key |
| habit_id | UUID | FK to `habits.id`; required |
| user_id | UUID | Owner ID; required |
| completion_date | DATE | Local completion date; required |
| completed_at | TIMESTAMPTZ | Default `now()` |

Add a unique constraint on `(habit_id, completion_date)` to prevent multiple check-ins for the same habit on the same local date. Validate that the habit belongs to the same user.

### 4.7 `notifications`

Stores reminders and application notifications.

| Field | Type | Constraints / Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Recipient; required |
| title | TEXT | Required |
| message | TEXT | Required |
| type | TEXT | `task`, `habit`, `goal`, `system` |
| scheduled_at | TIMESTAMPTZ | Nullable for immediate notifications |
| sent_at | TIMESTAMPTZ | Nullable |
| read_at | TIMESTAMPTZ | Nullable |
| status | TEXT | `pending`, `sent`, `failed`, `cancelled` |
| related_task_id | UUID | Optional FK to `tasks.id` |
| related_goal_id | UUID | Optional FK to `goals.id` |
| created_at | TIMESTAMPTZ | Default `now()` |

Do not store sensitive secrets or unnecessary personal data in notification content.

### 4.8 `weekly_reviews`

Stores user reflection records.

| Field | Type | Constraints / Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Review owner; required |
| week_start | DATE | Required; use a consistent week-start convention |
| accomplishments | TEXT | Optional reflection |
| challenges | TEXT | Optional reflection |
| improvements | TEXT | Optional reflection |
| created_at | TIMESTAMPTZ | Default `now()` |
| updated_at | TIMESTAMPTZ | Default `now()` |

Add a unique constraint on `(user_id, week_start)` if the product allows one review per user per week.

## 5. Data Relationships

```text
auth.users
   |
   +---- profiles
   |        |
   |        +---- goals
   |        |       |
   |        |       +---- milestones
   |        |       |
   |        |       +---- tasks
   |        |
   |        +---- tasks
   |        |
   |        +---- habits
   |        |       |
   |        |       +---- habit_logs
   |        |
   |        +---- notifications
   |        |
   |        +---- weekly_reviews
```

A task can optionally belong to a goal and/or milestone. A milestone must belong to one goal. A habit log must belong to one habit and one user.

## 6. Core Business Logic

### 6.1 Date and timezone handling

- Store event timestamps in UTC using `timestamptz`.
- Store date-only values such as goal start dates, due dates, and habit completion dates as PostgreSQL `DATE` values.
- Store each user's IANA timezone in their profile.
- Calculate today, overdue status, reminder delivery times, and habit schedules using the user's timezone.
- Do not assume every user is in `Africa/Lagos`; use it only as the initial default.

### 6.2 Goal progress

For goals with milestones:

```text
Goal progress = (completed milestones / total milestones) * 100
```

Rules:

- If a goal has no milestones, show an incomplete-plan state rather than displaying a misleading percentage.
- If a goal has milestones, calculate progress from milestone completion.
- Do not automatically mark a goal complete solely because its target date has passed.
- A user may complete a goal explicitly.

### 6.3 Milestone completion

For the MVP, a milestone can be marked complete explicitly by the user. If automatic completion is introduced, define the rule clearly, such as requiring all linked tasks to be completed. Do not mix manual and automatic completion without communicating the behaviour.

### 6.4 Daily task completion

```text
Daily completion percentage =
(completed tasks due today / total tasks due today) * 100
```

Rules:

- Include tasks whose local due date is today.
- Exclude tasks without a due date from this daily percentage.
- If there are no tasks due today, show an empty or no-planned-tasks state, not 0%.
- Completed tasks remain completed unless the user explicitly reopens them.

### 6.5 Overdue tasks

A task is overdue when:

- It has a due date earlier than the user's current local date; and
- Its status is not completed.

Tasks due today are not overdue until the local date changes. If time-specific deadlines are supported, apply the user's local time as well.

### 6.6 Habit consistency

```text
Habit consistency =
(completed scheduled check-ins / expected scheduled check-ins) * 100
```

Rules:

- Count only scheduled dates from the habit's start date through the current local date.
- Do not count future scheduled dates.
- Do not count unscheduled days.
- A missing check-in on a scheduled past date counts as incomplete.

### 6.7 Habit streak

Calculate consecutive completed scheduled occurrences, not simply consecutive calendar dates.

Examples:

- For a daily habit, consecutive days count as consecutive occurrences.
- For a weekday-only habit, weekends do not break the streak.
- For a Monday/Wednesday/Friday habit, only those scheduled occurrences affect the streak.

### 6.8 Reminder scheduling

- Reminder times should be interpreted in the user's timezone.
- Scheduled delivery records should be stored as UTC timestamps.
- A backend scheduled job must find due notifications, deliver them, and update their status.
- Use idempotent processing so a retry does not send the same reminder repeatedly.
- A browser timer alone is not reliable because the browser may be closed.

## 7. Application Routes

### 7.1 Public routes

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/login` | User login |
| `/signup` | Registration |
| `/forgot-password` | Password recovery |

### 7.2 Authenticated routes

| Route | Purpose |
|---|---|
| `/onboarding` | Initial user setup |
| `/dashboard` | Main dashboard |
| `/goals` | Goal overview |
| `/goals/new` | Create a goal |
| `/goals/[id]` | Goal details and milestones |
| `/tasks` | Task management |
| `/habits` | Habit tracking |
| `/progress` | Productivity analytics |
| `/reviews` | Weekly reflections |
| `/settings` | User preferences |

Protect authenticated routes using server-side session checks and redirect unauthenticated users to login.

## 8. Backend Operations

The first implementation can use Server Actions and Route Handlers rather than building a separate backend service.

### 8.1 Authentication

- Sign up.
- Sign in.
- Sign out.
- Reset password.
- Retrieve authenticated user and profile.

### 8.2 Goals

- Create goal.
- Retrieve current user's goals.
- Retrieve a goal and its milestones/tasks.
- Update goal.
- Pause or resume goal.
- Complete goal.
- Archive goal.

### 8.3 Milestones

- Create milestone.
- Retrieve milestones for a goal.
- Update milestone.
- Reorder milestones.
- Complete or reopen milestone.
- Delete milestone where permitted.

### 8.4 Tasks

- Create task.
- Retrieve tasks by date, status, and goal.
- Update task.
- Complete or reopen task.
- Delete task.
- Retrieve overdue tasks.

### 8.5 Habits

- Create habit.
- Update habit.
- Retrieve active habits.
- Pause or deactivate habit.
- Record check-in.
- Remove or correct a check-in where permitted.
- Retrieve habit history.
- Calculate streak and consistency.

### 8.6 Progress

- Calculate daily task progress.
- Calculate goal progress.
- Calculate habit consistency.
- Retrieve weekly statistics.

### 8.7 Notifications

- Create in-app notification.
- Retrieve user's notifications.
- Mark notification as read.
- Schedule reminder.
- Process due reminders through a protected scheduled job.

## 9. Security Requirements

- Use Supabase Auth for authentication.
- Enable Row Level Security on every user-owned table.
- Users must only access records belonging to their account.
- Validate all submitted data on the server using schemas such as Zod.
- Never expose the Supabase service-role key in browser code.
- Use the authenticated user's identity for ownership; never trust a client-supplied `user_id` without verifying it.
- Restrict database operations to authenticated and authorised users.
- Use secure environment variables.
- Validate that linked goals, milestones, tasks, habits, and logs belong to the same user.
- Apply appropriate database constraints to prevent invalid relationships and duplicate check-ins.
- Configure production authentication redirect URLs correctly.
- Avoid logging passwords, access tokens, or sensitive user content.

### 9.1 RLS policy intent

For each user-owned table, authenticated users should only be able to select, insert, update, or delete rows where the row's `user_id` matches `auth.uid()`.

For `profiles`, users should only access their own profile where `id = auth.uid()`.

For child records, policies and server-side checks should also ensure that referenced parent records belong to the same user. A simple `user_id` match is not enough if foreign keys can reference another user's records.

## 10. Validation Requirements

Recommended validation rules:

- Goal title is required and has a maximum length.
- Goal target date must not precede its start date.
- Task title is required.
- Task priority must be one of the supported values.
- Task due dates must be valid dates.
- A milestone must reference an existing goal owned by the current user.
- A task's goal and milestone, when provided, must belong to the current user and be consistent with each other.
- Habit frequency must be `daily` or `weekly`.
- Weekly target days must contain valid ISO weekday numbers without duplicates.
- Habit check-ins must be unique per habit and local completion date.
- User-provided text should be length-limited and safely rendered.

## 11. Notification Architecture

### 11.1 MVP

- In-app notification records.
- Dashboard overdue indicators.
- Reminder preferences stored in the database.
- A scheduled backend process for reminders if time permits.
- Optional email delivery through a provider such as Resend.

### 11.2 Future release

- Web Push API and service worker.
- Browser notification permissions and preferences.
- WhatsApp Business messaging integration, subject to provider approval and cost.
- More advanced reminder recurrence and delivery controls.

If scheduled delivery is not completed within the 48-hour sprint, clearly label reminders as in-app/manual MVP functionality rather than claiming background notifications are working.

## 12. Suggested Project Structure

```text
lockin/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   ├── signup/
│   │   └── forgot-password/
│   ├── (app)/
│   │   ├── dashboard/
│   │   ├── goals/
│   │   ├── tasks/
│   │   ├── habits/
│   │   ├── progress/
│   │   ├── reviews/
│   │   └── settings/
│   ├── onboarding/
│   ├── api/
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/
│   ├── layout/
│   ├── dashboard/
│   ├── goals/
│   ├── tasks/
│   ├── habits/
│   └── shared/
├── lib/
│   ├── supabase/
│   ├── validations/
│   ├── dates/
│   ├── calculations/
│   └── utils.ts
├── actions/
│   ├── goals.ts
│   ├── milestones.ts
│   ├── tasks.ts
│   ├── habits.ts
│   └── notifications.ts
├── types/
├── supabase/
│   └── migrations/
├── public/
└── README.md
```

Adjust the structure to the chosen Next.js conventions and installed Supabase SSR package. Keep server-only code out of client components.

## 13. Performance and Reliability

- Prefer server-side data access for authenticated pages where appropriate.
- Avoid unnecessary repeated database queries.
- Add indexes to commonly filtered fields, such as `user_id`, `due_date`, `status`, `goal_id`, and `habit_id`.
- Paginate historical records when necessary.
- Provide loading, empty, and error states.
- Handle expired sessions and network failures gracefully.
- Optimise images and avoid unnecessarily large client bundles.
- Ensure responsive rendering on common mobile and desktop screen sizes.

## 14. Testing Requirements

Test at minimum:

1. Account registration and authentication.
2. Password recovery.
3. Goal creation, editing, pausing, and completion.
4. Milestone creation and completion.
5. Task creation, editing, completion, and deletion.
6. Overdue task identification using the user's timezone.
7. Habit creation and scheduled check-ins.
8. Prevention of duplicate daily check-ins.
9. Habit streak calculation for daily and selected-weekday schedules.
10. Goal and daily progress calculations.
11. User data isolation through RLS.
12. Invalid or cross-user parent-child relationships.
13. Mobile and desktop responsiveness.
14. Loading, empty, and error states.
15. Reminder idempotency if scheduled notifications are implemented.

## 15. Deployment Requirements

1. Create a GitHub repository.
2. Create a Supabase project.
3. Configure local environment variables.
4. Implement and apply database migrations.
5. Configure Supabase Auth providers and redirect URLs.
6. Test RLS policies using separate test accounts.
7. Deploy the Next.js application through Vercel.
8. Configure production environment variables.
9. Configure the production site URL and authentication redirects.
10. Test the deployed application on mobile and desktop.
11. Verify that no service-role key or secret is exposed in the client bundle.

## 16. Environment Variables

Example variable names; values must be created in the relevant provider dashboards and must never be committed to source control.

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
APP_URL=
```

Only include `SUPABASE_SERVICE_ROLE_KEY` in server-only code if it is genuinely required. Prefer user-scoped Supabase clients and RLS for normal application operations.

## 17. 48-Hour Implementation Plan

### Day 1 — Core application

1. Set up Next.js, TypeScript, Tailwind CSS, and the component library.
2. Create the Supabase project and configure authentication.
3. Create database migrations and RLS policies for the core tables.
4. Build registration, login, and basic onboarding.
5. Build the authenticated application shell and dashboard layout.
6. Implement goal creation and management.
7. Implement milestone creation and management.
8. Implement task creation, listing, completion, and editing.

### Day 2 — Tracking and launch

1. Implement habit creation and check-ins.
2. Implement basic streak and consistency calculations.
3. Build progress summaries.
4. Add overdue task indicators and basic in-app reminders.
5. Add a simple weekly review if time allows.
6. Test core flows and security boundaries.
7. Test mobile responsiveness.
8. Deploy to Vercel and verify production behaviour.

### Scope control

Scheduled email and browser push notifications should be deferred if the core application is not stable. Do not sacrifice authentication, data integrity, or RLS to fit optional features into the sprint.

## 18. Future Technical Considerations

The architecture should be able to accommodate:

- AI-assisted goal breakdown.
- Calendar synchronisation.
- Automated email and push notifications.
- Subscription billing.
- Multi-device synchronisation.
- Accountability partners and shared goals.
- Advanced analytics.
- Native mobile applications.

These capabilities should be added only after the core product demonstrates user value.

## 19. Technical Principle

Build a reliable execution system first. Introduce automation, intelligence, and integrations only when the core product demonstrates real user value.

---

# Appendix — MVP Release Checklist

## Product readiness

- [ ] User can sign up and log in.
- [ ] User can complete or skip onboarding.
- [ ] User can create a goal.
- [ ] User can add milestones to a goal.
- [ ] User can create, edit, and complete tasks.
- [ ] User can create a habit.
- [ ] User can record a habit check-in.
- [ ] Dashboard shows today's tasks and habits.
- [ ] Overdue tasks are clearly identified.
- [ ] Progress values follow the documented calculation rules.

## Technical readiness

- [ ] Database migrations are committed.
- [ ] RLS is enabled on all user-owned tables.
- [ ] Cross-user access tests pass.
- [ ] Server-side validation is implemented.
- [ ] Environment variables are configured securely.
- [ ] No secrets are exposed in browser code.
- [ ] Loading, empty, and error states are implemented.
- [ ] Mobile responsiveness is checked.
- [ ] Production deployment is tested.

## Early validation

- [ ] At least five target users have tried the MVP.
- [ ] Users can explain the relationship between goals, milestones, tasks, and habits.
- [ ] At least three users have returned to use the product on another day.
- [ ] Feedback has been collected on the dashboard and reminder experience.
- [ ] Pricing has been discussed with potential users before payment features are built.

---

**End of document.**
