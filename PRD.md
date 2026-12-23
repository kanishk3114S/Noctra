# NOCTRA — Product Requirements Document

**Version:** 1.8  
**Date:** December 22, 2026  
**Status:** Ready for implementation  
**Product:** Full-stack sleep and personal goal tracking platform  
**Primary coding agent:** Claude Code  
**Functional reference (features and architecture only, never the interface):** https://github.com/pudeesht/trackmylife  
**Development tooling:** Hairline, Unslop, Hallmark, 21st.dev MCP

---

# PART 1 — PRODUCT VISION

## 1. Product Overview

### 1.1 Vision

NOCTRA is a personal analytics platform where users manually track their sleep and personal goals through interactive contribution-style heatmaps.

Think GitHub contribution graphs combined with a premium sleep analytics dashboard and a customizable habit tracker.

The product revolves around three experiences:

1. Recording sleep sessions with precise start and end times.
2. Understanding sleeping patterns through yearly, monthly and weekly heatmaps.
3. Creating personalized goals, tracking progress and visualizing consistency through independent heatmaps.

### 1.2 Problem Statement

People often struggle to understand their sleeping habits and maintain consistency with personal goals.

Existing approaches involve spreadsheets, notes or multiple disconnected applications.

NOCTRA provides a centralized platform where personal activities become measurable and visually understandable.

### 1.3 Product Philosophy

- Manual-first: Users control their own tracking data.
- Visual-first: Heatmaps are the primary experience.
- Zero friction: Recording sleep should take less than 30 seconds.
- Privacy-first: All personal records are private by default.
- Modular: New tracking categories should be easy to introduce.
- Performance-first: Visual sophistication must not compromise performance.

### 1.4 Target Audience

- Students.
- Developers and working professionals.
- Fitness enthusiasts.
- Productivity enthusiasts.
- People interested in improving their sleep consistency.

---

# PART 2 — MVP REQUIREMENTS

## 2. Core Features

| Feature | Priority |
|---|---|
| Registration and authentication | P0 |
| Manual sleep logging | P0 |
| Edit and delete sleep sessions | P0 |
| Yearly sleep heatmap | P0 |
| Monthly and weekly views | P0 |
| Sleep duration statistics | P0 |
| Create and manage goals | P0 |
| Independent goal heatmaps | P0 |
| Daily progress recording | P0 |
| Historical editing | P0 |
| Responsive dashboard | P0 |
| Sleep history | P0 |
| Sleep analytics charts | P1 |
| CSV export | P1 |
| Customization and themes | P1 |
| Public or private profile, with picture and bio | P1 |
| Explore other people's sleep, and comment | P1 |
| Notifications | P2 |
| AI insights | Phase 2 |

### Explicitly excluded from MVP

- Smartwatch integration.
- Automatic sleep detection.
- Apple Health and Google Fit.
- Profiles visible without signing in.
- Social leaderboards.
- AI chatbots.
- Medical diagnosis.
- Native mobile applications.

The first release must function completely without an AI provider.

---

# PART 3 — APPLICATION STRUCTURE

## 3. Navigation

Primary navigation:

1. Overview
2. Sleep
3. Goals
4. Insights
5. Explore
6. Settings

Sleep and every active goal also share a strip of tabs on their pages, so moving between them keeps the same frame.

Desktop uses a collapsible sidebar. Mobile uses compact navigation.

## 4. Routes

| Route | Function |
|---|---|
| `/` | Landing page |
| `/login` | Authentication |
| `/signup` | Registration |
| `/dashboard` | Overview |
| `/sleep` | Sleep tracking |
| `/goals` | Goal management |
| `/goals/[goalId]` | Individual goal details |
| `/insights` | Historical analytics |
| `/explore` | People with a public profile |
| `/people/[username]` | One person's public profile |
| `/settings` | Profile and preferences |

All application routes must be protected by authentication.

---

# PART 4 — DASHBOARD

## 5. Dashboard Experience

The dashboard is the application's central screen.

### 5.1 Header

Display:
- User greeting.
- Current date.
- Quick Log Sleep action.
- Current sleep target.

### 5.2 Statistics Grid

Four primary statistics:

| Statistic | Description |
|---|---|
| Average Sleep | Average daily sleep duration |
| Sleep Target | Percentage of logged days meeting target |
| Total Sleep | Total recorded sleep hours |
| Best Streak | Longest consecutive target-achievement streak |

All statistics must come from actual database records.

### 5.3 Sleep Overview

Display:
- Last recorded sleep session.
- Bedtime.
- Wake-up time.
- Sleep duration.
- Optional quality rating.
- Difference between recorded sleep and target.

### 5.4 Heatmap

The central dashboard visualization.

Include:
- Year selector.
- Year, month and week toggles.
- Dynamic color legend.
- Clickable cells.
- Tooltips.
- Current-day outline.

### 5.5 Goals Overview

Each goal card includes:
- Icon.
- Goal title.
- Daily target.
- Recorded progress.
- Completion percentage.
- Mini heatmap.
- Link to individual goal page.

### 5.6 Recent Activity

Display the latest sleep sessions and goal updates.

Selecting an activity opens its detail view.

---

# PART 5 — SLEEP TRACKING

## 6. Manual Sleep Logging

### 6.1 Required Fields

| Field | Type | Required |
|---|---|---|
| Sleep date | Date | Yes |
| Start date and time | Datetime | Yes |
| End date and time | Datetime | Yes |
| Session type | Main sleep / Nap | Yes |
| Quality | Rating 1–5 | Optional |
| Notes | Text | Optional |

Calculate duration automatically.

Example:

Bedtime: 11:30 PM  
Wake-up: 7:30 AM  
Total: 8 hours.

Include a Last Night preset that prepopulates sensible defaults without preventing manual edits.

### 6.2 Sleep CRUD

Users must be able to:

- Create sessions.
- Edit sessions.
- Delete sessions.
- Add multiple non-overlapping sessions on the same reporting date.
- Record naps separately.
- Add notes and quality ratings.
- Edit historical entries.

### 6.3 Date Attribution

The reporting date represents the local date on which the user woke up.

Example:

Start: December 21, 11:30 PM  
End: December 22, 7:30 AM  
Heatmap date: December 22.

This avoids confusion between bedtime and the day being tracked.

### 6.4 Validation

- End must be after start.
- Duration must be positive.
- Duration cannot exceed 24 hours.
- Overlapping sessions for the same user are rejected.
- Validation errors must be understandable.
- Deletions require confirmation or provide undo.

### 6.5 Sleep Heatmap Values

Aggregate all non-overlapping sleep sessions for a reporting date.

| Progress against target | Color intensity |
|---|---|
| Untracked | Empty |
| Below 50% | Level 1 |
| 50–74% | Level 2 |
| 75–89% | Level 3 |
| 90–109% | Level 4 |
| 110%+ | Level 5 |

Duration and sleep-quality rating must remain separate metrics.

Do not interpret heatmap intensity as a medical assessment.

---

# PART 6 — REUSABLE HEATMAP ENGINE

## 7. Architecture

Implement one shared heatmap rendering component for sleep and goals.

It should accept:

- Date range.
- Daily values.
- Metric type.
- Target value.
- Color palette.
- Tooltip formatter.
- Date click handler.
- View mode.

Do not independently implement a new heatmap for each tracking category.

### 7.1 Year View

Use a contribution-style calendar.

Requirements:

- Twelve month labels.
- Sunday-to-Saturday arrangement.
- Weeks represented by columns.
- Correct month alignment.
- Leap-year support.
- Compact square cells.
- Horizontal scrolling when necessary.
- Current date outline.

Suggested desktop size: 11–13px per cell.

### 7.2 Month View

- Traditional calendar layout.
- Seven columns.
- Day numbers.
- Dynamic colors.
- Larger cells.
- Previous/next month controls.

Suggested cell size: 36–42px.

### 7.3 Week View

- Seven large cells.
- Previous and next week controls.
- Date and value labels.
- Current-day highlighting.

### 7.4 Cell Interaction

Existing sleep date:
- Show sessions.
- Show total duration.
- Display notes and quality.
- Allow editing and deletion.

Empty sleep date:
- Open Add Sleep dialog.
- Prepopulate the selected date.

Goal date:
- Display recorded progress.
- Allow entry and editing.

All dates must be selectable, including untracked dates.

### 7.5 Tooltips

Example:

December 22, 2026  
Sleep: 8h 10m  
Target: 8h  
Target achieved: Yes.

Tooltips must support keyboard access and mobile interactions. On touch screens a tap opens the day, which shows the same facts.

Dates after today are drawn but can't be picked, because sleep can't be logged ahead.

---

# PART 7 — PERSONAL GOAL TRACKING

## 8. Goal Creation

Users can create unlimited personal goals, subject to reasonable application safeguards.

Examples:

- Read 30 minutes.
- Study 4 hours.
- Exercise.
- Meditate.
- Solve 5 DSA problems.
- Drink a specified quantity of water.

Each goal has its own independent heatmap.

### 8.1 Goal Fields

| Field | Description |
|---|---|
| Name | Goal title |
| Description | Optional explanation |
| Icon | Selectable icon |
| Color | Custom heatmap color |
| Tracking type | Boolean, duration, count |
| Daily target | Target value |
| Unit | Minutes, hours, problems, etc. |

### 8.2 Tracking Types

**Boolean**

Example: Workout.

- 1 = Completed.
- 0 = Explicitly recorded incomplete.

**Duration**

Example: Reading.

Target: 30 minutes.

Actual: 20 minutes.

Completion: 66.7%.

**Count**

Example: Solve 5 DSA problems.

Target: 5.

Actual: 4.

Completion: 80%.

### 8.3 Individual Goal Page

Route: `/goals/[goalId]`

A goal opens as a NOCTRA of its own, with the same parts as the sleep overview: its year as a moon, today, figures and calendar. Creating a goal opens it.

Display:
- Goal information.
- Target.
- Current progress.
- Yearly heatmap.
- Month/week toggles.
- Current streak.
- Longest streak.
- Completion percentage.
- Total completed days.
- Recent activity.

### 8.4 Goal Management

Users can:

- Create goals.
- Edit information.
- Change targets.
- Change icons and colors.
- Add historical progress.
- Update daily progress.
- Archive goals.
- Delete goals.

Archiving must preserve historical records.

Rules:

- The tracking type is chosen once. Changing it would give every recorded day another meaning.
- Heatmaps, percentages and streaks use the current target, so a new target also applies to past days.
- An account holds up to 100 goals, archived ones included.
- The current streak survives until today is recorded as a miss, because there is still time to reach the target. A day without a record ends a streak.
- Completion percentage is the share of recorded days that met the target.

### 8.5 Missing versus Incomplete

An unlogged day must differ visually from a day where the user explicitly records zero.

Do not treat missing data as zero by default.

---

# PART 8 — ANALYTICS

## 9. Sleep Analytics

Required metrics:

1. Average sleep duration.
2. Median sleep duration.
3. Total sleep hours.
4. Percentage of logged days meeting target.
5. Average bedtime.
6. Average wake-up time.
7. Bedtime consistency.
8. Current streak.
9. Longest streak.
10. Historical duration trends.

### 9.1 Charts

Charts are drawn with the product's own marks in plain HTML, without a chart library. That keeps the page light and the charts in the same language as the heatmap and the night axis. They cover:

- Sleep duration over time.
- Target versus actual.
- Weekly average sleep, used for ranges over 92 days.
- Bedtime and wake-up trends.
- Goal completion, beside the sleep of the same day.

### 9.2 Date Filters

- Last 7 days.
- Last 30 days.
- Last 90 days.
- Current year.
- Previous year.
- Custom date range, up to two years.

### 9.3 Formulas

Average sleep:

Total recorded sleep minutes / Days with recorded sleep.

Target achievement:

Days meeting target / Days with recorded sleep × 100.

Bedtime and wake-up averages:

Clock times averaged around the clock, straight through midnight. Main sleep only; naps are left out. The longest counts if a day has two.

Bedtime drift (consistency):

Average distance of each bedtime from the average bedtime. Smaller is steadier.

Median:

The middle recorded day, or halfway between the middle two.

Streaks:

Calendar days in a row on target. The longest is within the chosen dates; the current one ends today, or yesterday while today is not logged.

Goals beside sleep:

Days a goal met its target / Days it was recorded × 100, split by whether that date's sleep met the sleep target. Shown only with at least 5 recorded days on each side, and never described as cause and effect.

### 9.4 CSV Export

Two files, sleep and goals, with everything the user recorded. Text that a spreadsheet would run as a formula is stored as text.

---

# PART 9 — AUTHENTICATION AND DATABASE

## 10. Authentication

Use Neon Managed Better Auth through the official `@neon/auth` Next.js SDK. Do not run a separate Better Auth server, and do not use the deprecated `@neondatabase/auth` package.

Requirements:
- Email/password registration.
- Login.
- Logout.
- Password recovery.
- Persistent sessions.
- Protected routes.
- Server-side session validation.

Sign-in, sign-up and password forms call the SDK from Server Actions. The session lives in HTTP-only cookies and never reaches browser JavaScript.

Google OAuth can be introduced later.

## 11. User Profile

Store:

- UUID (the Managed Better Auth user ID).
- Display name.
- Email (kept by Managed Better Auth, not copied into `profiles`).
- IANA timezone.
- Daily sleep target.
- Preferred theme.
- Username, bio and picture (all optional).
- Whether the profile is public, and whether it shares notes and goals and takes comments.
- Creation timestamp.

### 11.1 Public Profiles

- A profile is private until its owner makes it public. That needs a username.
- A public profile shows people signed in to NOCTRA the name, username, picture, bio, sleep target and every sleep with its times and quality.
- Notes and goals are shared only when the owner turns each on. Both start off. A goal's own notes and description, the email and the timezone are never shared.
- Making a profile private hides everything at once, comments included. Turning it back on brings them back.
- People can comment on a profile or on one sleep. The author and the profile's owner can delete a comment. One person can write 30 an hour.
- New comments are shown on the owner's overview until marked as read.
- Anyone can block a person from their profile or from a comment. It works both ways: neither finds the other or sees their comments, and what the blocked person wrote on the blocker's profile is hidden from everyone. They aren't told. Unblocking in settings brings everything back.
- Anyone can report a profile or a comment with a reason. The report keeps a copy of what it said. One person can send 20 a day.
- Moderators review reports at `/reports`: delete the comment, hide the profile, or dismiss. The owner of a hidden profile is told on their own profile, and can't comment on others until it is shown again.
- Pictures are shrunk in the browser to a small JPEG, which also drops the location a phone stores in them, and are kept in Postgres.

## 12. Database Architecture

Use Neon PostgreSQL. The schema is defined with Drizzle ORM in `src/db/schema.ts`, and every change ships as a version-controlled migration in `drizzle/`.

`profiles.id` is the authenticated user ID. Every other user-owned table references `profiles` with `ON DELETE CASCADE`, so deleting a profile removes all of that person's data. `profiles.timezone` stays empty until the user's timezone is known; it is never guessed. Only the user sets it, in settings. Until then new sleep starts in the timezone of the device in use.

### Table 1: profiles

| Column | Type |
|---|---|
| id | UUID |
| display_name | TEXT |
| timezone | TEXT |
| sleep_target_minutes | INTEGER |
| theme | TEXT |
| username | TEXT, unique |
| bio | TEXT |
| is_public, shares_notes, shares_goals, allows_comments | BOOLEAN |
| comments_seen_at | TIMESTAMPTZ |
| created_at | TIMESTAMPTZ |
| updated_at | TIMESTAMPTZ |

### Table 2: sleep_sessions

| Column | Type |
|---|---|
| id | UUID |
| user_id | UUID |
| sleep_date | DATE |
| start_at | TIMESTAMPTZ |
| end_at | TIMESTAMPTZ |
| timezone | TEXT |
| session_type | TEXT |
| quality | SMALLINT |
| note | TEXT |
| created_at | TIMESTAMPTZ |
| updated_at | TIMESTAMPTZ |

Indexes:

- `(user_id, sleep_date)`
- `(user_id, start_at)`

Overlapping sessions for one user are rejected by a PostgreSQL exclusion constraint (`btree_gist`). A check constraint keeps `sleep_date` equal to the local date of `end_at` in the stored timezone.

### Table 3: goals

| Column | Type |
|---|---|
| id | UUID |
| user_id | UUID |
| name | TEXT |
| description | TEXT |
| icon | TEXT |
| color | TEXT |
| tracking_type | TEXT |
| target_value | NUMERIC |
| unit | TEXT |
| sort_order | INTEGER |
| archived_at | TIMESTAMPTZ |
| created_at | TIMESTAMPTZ |
| updated_at | TIMESTAMPTZ |

### Table 4: goal_entries

| Column | Type |
|---|---|
| id | UUID |
| goal_id | UUID |
| user_id | UUID |
| entry_date | DATE |
| value | NUMERIC |
| note | TEXT |
| created_at | TIMESTAMPTZ |
| updated_at | TIMESTAMPTZ |

Unique constraint:

`(goal_id, entry_date)`.

Use a composite ownership-safe foreign key between goals and goal entries.

### Table 5: avatars

One small JPEG per person, with a new ID each time it changes, so a picture can be cached forever.

### Table 6: comments

Who wrote it, whose profile it is on, the sleep it is about (or none), the words and when.

### Table 7: blocks

Who blocked whom. Only the blocker can read or remove it.

### Table 8: reports

Who reported whom, whether it is a profile or a comment, what it said, the reason and the outcome. No request can touch this table, nor `moderators` and `hidden_profiles`; only the functions in `drizzle/0006_block_report.sql` do.

## 13. Security

Enable Row Level Security on every user-owned table. RLS must never be disabled to work around an error.

The app reads and writes user data through the Neon Data API with the signed-in user's JWT. The Data API verifies the token, switches to the PostgreSQL role in its `role` claim (`authenticated`), and exposes its `sub` claim as `auth.user_id()`. Policies compare that value with the row owner. The `anonymous` role has no access to user tables.

Requirements:

- SELECT must enforce ownership.
- INSERT must enforce ownership.
- UPDATE must enforce ownership.
- DELETE must enforce ownership.
- Never trust a browser-supplied user ID.
- Row policies stay owner-only, public profiles included. What others may see comes only from database functions that check the profile is public and return chosen columns.
- Never expose the database connection strings or the auth cookie secret to the browser.
- Never use the database owner connection to serve user requests. It bypasses RLS and exists only for migrations.
- All mutations must verify authenticated ownership.
- Account deletion must remove associated data. It asks for the password again, then removes the login and every row in one transaction through `delete_account()`.
- Changing a password asks for the current one and logs out every other device.

Timezone handling must use actual timestamps, local reporting dates and stored timezone information.

---

# PART 10 — TECHNOLOGY STACK

## 14. Frontend

| Technology | Usage |
|---|---|
| Next.js App Router | Application framework |
| React | UI architecture |
| TypeScript | Type safety |
| Tailwind CSS v4 | Styling |
| shadcn/ui | Reusable components |
| Radix UI | Accessible primitives |
| Motion | Animations |
| Lucide React | Icons |
| date-fns | Date calculations |
| @date-fns/tz | Timezone utilities |
| React Hook Form | Forms |
| Zod | Validation |
| TanStack Query | Client caching and mutations |

## 15. Backend

| Technology | Usage |
|---|---|
| Next.js Route Handlers | REST APIs |
| Neon PostgreSQL | Database |
| Neon Managed Better Auth (`@neon/auth`) | Authentication and cookie sessions |
| Neon Data API (`@neon/postgrest-js`) | Database access with the user's JWT |
| PostgreSQL RLS | Authorization |
| Drizzle ORM and drizzle-kit | Typed schema and SQL migrations |

**Architecture decision:** Use one Next.js application rather than introducing a separate Express backend in v1.

## 16. Testing

- Vitest.
- React Testing Library.
- Playwright.
- ESLint.
- TypeScript strict mode.

## 17. Deployment

- Vercel.
- Neon.
- GitHub Actions.
- Sentry (optional).

---

# PART 11 — VISUAL IDENTITY AND DESIGN SYSTEM

## 18. Design Direction

Product identity: **Fill the Moon**

One night lights one tile. A year of nights is a moon of 365 tiles, and the same tiles laid flat are the heatmap. The landing page runs through a single night, from dusk to morning.

NOCTRA must not look like a generic AI-generated dashboard.

The visual experience should feel sophisticated, calm, tactile and data-driven.

### 18.1 Palette

| Role | Colour | Meaning |
|---|---|---|
| Moonlight | Warm ivory | Sleep, the main action, the current selection |
| Bedtime | Blue | Falling asleep |
| Waking | Apricot | Waking up, and today |
| Heat scale | Dark: shadow to full moonlight. Light: greys, blue, then yellows | Share of target |
| Hatching or a hollow tile | No fill | Not recorded |

Exact values live in `src/app/globals.css`. Each `data-sky` value (dusk, evening, midnight, blue-hour, morning) repaints the neutrals for one section.

### 18.2 Typography

- Lexend, light, for headings and large figures.
- Hanken Grotesk for everything else, with tabular figures for times and durations.

### 18.3 Animation

Use motion for:
- Heatmap feedback.
- Modals and dialogs.
- Sidebar navigation.
- Statistics transitions.
- Goal completion.
- Meaningful loading states.

Do not animate every element.

Respect `prefers-reduced-motion`.

### 18.4 Responsive Design

Desktop:
- Sidebar.
- Full yearly heatmap.
- Two-column dashboard.

Tablet:
- Collapsible sidebar.
- Flexible grids.

Mobile:
- Compact navigation.
- Single-column layout.
- Scrollable yearly heatmap.
- Larger clickable cells.
- Touch-friendly dialogs.

---

# PART 12 — CLAUDE CODE DEVELOPMENT ENVIRONMENT

## 19. Development Agent Architecture

Claude Code is the primary development agent for this project.

Its responsibilities include:

- Understanding the PRD.
- Planning implementation.
- Generating UI.
- Writing frontend and backend code.
- Creating database migrations.
- Integrating UI components.
- Testing functionality.
- Refactoring.
- Reviewing responsive behavior.
- Optimizing performance.

The agent must use the installed specialist skills when the task matches their purpose.

### 19.1 Required Skills and Integrations

#### A. Hairline

Repository:

https://github.com/lucasmarkes/hairline

Skills provided:

- `hairline-create`
- `hairline-adopt`

Purpose:

Create custom pointer-responsive visual figures and interactive illustrations.

Application:

- Landing-page hero visuals.
- Empty-state illustrations.
- Onboarding visuals.
- Special interactive decorative elements.

Example:

`/hairline-create a moon orbiting a minimal sleep tracking dashboard`

Use `/hairline-adopt` when an existing SVG illustration or logo needs to become an interactive figure.

Hairline also provides an optional React package:

```bash
npm i @lucasmarkes/hairline
```

Example:

```tsx
import { Terrain } from "@lucasmarkes/hairline/react";

export function Hero() {
  return <Terrain />;
}
```

The package is optional. Install it only when its existing interactive figures genuinely add value.

Do not use animated figures inside every card, form or heatmap cell.

#### B. Unslop

Repository:

https://github.com/heydamir/unslop

Purpose:

Act as a visual design reviewer.

It identifies:
- Generic AI dashboard patterns.
- Unnecessary gradients and glows.
- Bad spacing.
- Inconsistent typography.
- Weak icon choices.
- Generic copy.
- Unnecessary decoration.
- Poor visual hierarchy.

It should audit existing screens and refine them in controlled passes.

Usage:

`/unslop this dashboard`

Or invoke its specific skill name if required:

`/unslop:unslop`

Its workflow includes:
1. Audit the current screen.
2. Establish a visual direction.
3. Identify design problems.
4. Apply improvements in passes.
5. Validate the resulting interface.

Use it after a meaningful screen or feature has been implemented.

Do not redesign a screen that already works well merely to create activity.

#### C. Hallmark

Repository:

https://github.com/Nutlope/hallmark

Purpose:

Establish a strong design direction and prevent generic AI-generated interfaces.

Responsibilities:
- Explore appropriate visual themes.
- Build pages around their actual user purpose.
- Maintain accessibility and contrast.
- Check responsive layouts.
- Review focus states.
- Respect reduced motion.
- Prevent fabricated content and broken functionality.
- Perform browser-based design validation where available.

Usage:

`/hallmark build the NOCTRA dashboard`

`/hallmark audit ./src/app`

`/hallmark redesign ./src/app`

Hallmark must preserve existing application functionality when redesigning existing screens.

Behavior, routing, form submissions, handlers and actual data connections must not disappear during visual redesign.

Use its browser linting and multi-width checks as part of the design-quality process.

### 19.2 Skill Responsibilities

| Skill | When Claude should invoke it |
|---|---|
| Hallmark | New major screens and initial visual direction |
| Unslop | Refining and auditing existing screens |
| Hairline Create | A new custom interactive visual is needed |
| Hairline Adopt | An existing SVG needs an interactive treatment |
| 21st.dev | A reusable UI component is needed or a design direction should be explored |

### 19.3 Avoid Skill Conflicts

Hallmark and Unslop overlap in their mission, so they must not independently rewrite the same screen in the same pass.

Use this sequence:

1. Hallmark establishes the screen's visual direction and design requirements.
2. Claude implements the functional screen.
3. Unslop audits the implemented screen and improves its visual quality.
4. Hallmark's checks can be used again for major redesigns or accessibility review.
5. Playwright validates the actual behavior.

Hairline is optional and should only be used when a custom visual interaction is appropriate.

21st.dev provides components and design exploration, not permission to ignore the established design system.

---

# PART 13 — AUTOMATIC CLAUDE SKILL SELECTION

## 20. Project-Level Claude Instructions

Create a root-level `CLAUDE.md`.

This file is the project's persistent development instruction document.

It must instruct Claude to:

1. Read the PRD before implementing a significant feature.
2. Inspect the existing architecture before writing code.
3. Detect and use installed specialist skills when relevant.
4. Use Hallmark for new screen design.
5. Use Unslop to audit existing UI.
6. Use Hairline for suitable bespoke visuals.
7. Use 21st.dev to search for real reusable components.
8. Preserve existing functionality during redesign.
9. Follow existing design tokens and coding conventions.
10. Test the build after implementation.
11. Avoid unnecessary dependencies.
12. Never commit credentials or environment secrets.

### 20.1 Mandatory Skill-Selection Policy

Claude must make a skill-selection decision before every significant UI task.

This is not an instruction to run every skill on every change.

**For new UI:**

- Read the existing design system.
- Invoke Hallmark for new major screens.
- Search 21st.dev for components that would materially improve the implementation.
- Use Hairline if the design calls for a custom interactive illustration.

**For existing UI:**

- Inspect the screen.
- Use Unslop for a meaningful visual audit.
- Use Hallmark when major structural or accessibility checks are required.

**For shared components:**

- Search 21st.dev first when a suitable external component could save development effort.
- Review the component and all of its dependencies.
- Adapt it to NOCTRA's existing color tokens.
- Preserve functionality and responsive behavior.

**For backend-only tasks:**

- Do not invoke visual design skills unnecessarily.
- Prioritize database integrity, validation, security and testing.

### 20.2 Automatic Invocation Versus Explicit Invocation

Claude should automatically identify relevant skills from installed skill descriptions and project instructions.

However, explicit invocation is required when automatic discovery does not select the intended skill.

Examples:

`/hallmark build a sleep dashboard`

`/unslop review the sleep heatmap`

`/hairline-create a constellation-inspired sleep illustration`

`/hairline-adopt public/moon.svg`

This combination of installed skills and project-specific instructions is the mechanism for making the workflow consistent across development sessions.

### 20.3 Important Distinction

These are developer-agent tools.

They are NOT runtime plugins for the NOCTRA end-user application.

Do not include their development credentials, packages or MCP configuration in the public frontend bundle.

---

# PART 14 — SKILL INSTALLATION

## 21. Initial Project Setup

Use the official Skills CLI to install repository skills into the current project and target Claude Code.

The project scope should be preferred so the development configuration can be shared with collaborators.

Install the skill manager if needed through `npx`.

### 21.1 Hairline

Run from the project root:

```bash
npx skills add lucasmarkes/hairline -a claude-code
```

Install both `hairline-create` and `hairline-adopt`.

### 21.2 Hallmark

```bash
npx skills add nutlope/hallmark -a claude-code
```

### 21.3 Unslop

Install as a Claude Code project plugin:

```bash
claude plugin marketplace add heydamir/unslop

claude plugin install unslop@heydamir --scope project
```

The project plugin configuration should be committed to `.claude/settings.json` where appropriate.

Restart Claude Code or reload plugins:

```text
/reload-plugins
```

Use the upstream plugin update mechanism:

```bash
claude plugin update unslop@heydamir
```

### 21.4 Skills Installation Requirements

- Run project-scoped skill installation from the repository root.
- Target `claude-code`.
- Do not install globally unless intentionally required.
- Keep `skills-lock.json` under version control when generated.
- Pin or record skill versions where possible.
- Review updates before adopting them.
- Avoid duplicate copies of the same skill.
- Document any installation failure.

The current Skills CLI installs to project scope by default and supports explicitly selecting Claude Code.

---

# PART 15 — 21ST.DEV MCP INTEGRATION

## 22. 21st.dev

Website:

https://21st.dev/mcp

Purpose:

Provide Claude Code with a component discovery, installation and design workflow.

It should be used to find existing high-quality components before writing complex UI components from scratch.

### 22.1 Required Capabilities

Claude should be able to:

- Search the component catalog.
- Inspect actual component code.
- Install selected components.
- Install listed dependencies.
- Adapt components to existing project conventions.
- Explore design directions.
- Generate visual variations when appropriate.
- Review existing UI.
- Check component implementation quality.

### 22.2 CLI Installation

Install globally:

```bash
npm i -g @21st-dev/cli
```

Authenticate:

```bash
21st login
```

The login opens a browser and saves an authentication token locally.

Install the agent skill:

```bash
npx @21st-dev/cli install-skill
```

The purpose is to let Claude discover the correct CLI workflow without manually prompting for every terminal command.

### 22.3 21st.dev MCP for Claude Code

For native Claude Code MCP integration, the official Claude Code plugin can be installed:

```text
/plugin marketplace add 21st-dev/claude-code-plugin

/plugin install 21st@21st
```

This plugin bundles the 21st server integration with its skills.

Choose one primary installation path for the bundled 21st skill. Do not create duplicate conflicting copies through repeated installations.

Where direct MCP operations are required, use the native integration. Where terminal operations are sufficient, use the authenticated CLI.

### 22.4 Core Component Workflow

Example:

User request:

"Create an elegant sleep logging modal."

Claude should:

1. Search 21st.dev for a suitable modal or form composition.
2. Inspect relevant results.
3. Select an appropriate component.
4. Read its actual implementation.
5. Review dependencies.
6. Integrate it into the project.
7. Replace hardcoded styling with NOCTRA design tokens.
8. Ensure responsive behavior.
9. Run type checking.
10. Test the modal's actual functionality.

Relevant CLI patterns:

```bash
21st search "sleep tracking dashboard"

21st find "modal form"

21st add <component-id>

21st check src/
```

Use the actual component ID returned by search. Never invent component IDs.

### 22.5 Design Exploration

For significant new pages:

```bash
21st create "premium dark sleep analytics dashboard" --variants 3
```

Use this only when multiple design directions are genuinely useful.

Evaluate variations against:
- NOCTRA design identity.
- Usability.
- Component consistency.
- Responsiveness.
- Functional requirements.

Do not select a design simply because it has the most visual effects.

21st AI generation may consume separate AI credits. Do not trigger paid generation unnecessarily.

### 22.6 Component Quality Requirements

Imported components must:

- Work with TypeScript.
- Respect the existing theme.
- Be accessible.
- Be responsive.
- Avoid unnecessary dependencies.
- Avoid duplicated business logic.
- Pass build and type checks.
- Be maintained inside the project repository.

Do not import an entire external UI library when one small component is sufficient.

### 22.7 CI and Script Authentication

Interactive development:

```bash
21st login
```

CI or scripted use:

```bash
export API_KEY_21ST="$API_KEY_21ST"
```

Or pass the key:

```bash
21st search "modal" --api-key "$API_KEY_21ST"
```

The actual key must come from a secure environment variable or secret manager.

Never:

- Hardcode API keys.
- Commit API keys.
- Put keys in frontend environment variables.
- Print keys in CI logs.
- Include authentication files in Git.

Add local authentication files and secret-bearing environment files to `.gitignore` as applicable.

---

# PART 16 — REPOSITORY STRUCTURE

## 23. Proposed Structure

```text
noctra/
│
├── .claude/
│   ├── settings.json
│   └── skills/
│
├── .agents/
│   └── skills/
│
├── CLAUDE.md
│
├── PRD.md
│
├── src/
│   ├── app/
│   │   ├── (marketing)/
│   │   ├── (auth)/
│   │   ├── (app)/
│   │   │   ├── dashboard/
│   │   │   ├── sleep/
│   │   │   ├── goals/
│   │   │   │   └── [goalId]/
│   │   │   ├── insights/
│   │   │   └── settings/
│   │   │
│   │   ├── api/
│   │   │   ├── sleep-sessions/
│   │   │   ├── goals/
│   │   │   └── analytics/
│   │   │
│   │   └── layout.tsx
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── heatmap/
│   │   ├── charts/
│   │   ├── layout/
│   │   └── shared/
│   │
│   ├── features/
│   │   ├── sleep/
│   │   ├── goals/
│   │   └── analytics/
│   │
│   ├── db/
│   │   ├── schema.ts
│   │   └── types.ts
│   │
│   ├── lib/
│   │   ├── auth/
│   │   ├── data-api/
│   │   ├── dates/
│   │   ├── validation/
│   │   └── utils/
│   │
│   └── types/
│
├── drizzle/
│   └── (SQL migrations)
│
├── drizzle.config.ts
│
├── tests/
│   ├── unit/
│   ├── integration/   (local Postgres, simulated Neon roles)
│   ├── neon/          (real Neon project)
│   └── e2e/
│
├── public/
│
├── .env.example
├── .gitignore
├── skills-lock.json
└── package.json
```

The Skills CLI may use `.agents/skills/` as its canonical project directory and create agent-specific links. Keep its generated layout intact rather than manually duplicating skills.

---

# PART 17 — BACKEND APIs

## 24. Sleep APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/sleep-sessions` | Fetch sleep history |
| POST | `/api/sleep-sessions` | Create session |
| PATCH | `/api/sleep-sessions/[id]` | Update session |
| DELETE | `/api/sleep-sessions/[id]` | Delete session |
| GET | `/api/insights?from=2023-01-01&to=2023-12-31` | Sleep and goal days for a range Insights has not loaded |
| GET | `/api/export/sleep`, `/api/export/goals` | Everything recorded, as CSV |
| GET | `/api/sleep-days?year=2025` | Total sleep per date for one year |

`GET /api/sleep-sessions` takes `?date=YYYY-MM-DD` and returns that day's sleep for the heatmap. The Sleep page reads its history on the server. Pages load ahead and are kept in the browser's memory, so moving between them takes no request. Every save clears that memory, logging out wipes it, and it is read again in the background once it is five minutes old. Personal data is never cached on the server; only the short-lived access token is, for up to a minute, per session. Insights loads this year and last year with the page, so changing between preset ranges asks the server for nothing.

A client sends the waking date, both clock times and the timezone. The server works out the timestamps and rejects times that are in the future, skipped by a clock change, longer than 24 hours or overlapping another entry. Changes are accepted only from NOCTRA's own origin.

## 25. Goal APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/goals` | Create goal |
| PATCH | `/api/profile` | Update sleep target and timezone |
| PATCH | `/api/goals/[id]` | Update goal, or archive and restore it with `archived` |
| DELETE | `/api/goals/[id]` | Delete goal |
| GET | `/api/goals/[id]/entries/[date]` | One day with its note |
| PUT | `/api/goals/[id]/entries/[date]` | Upsert daily progress |
| DELETE | `/api/goals/[id]/entries/[date]` | Delete progress |

The goal pages read goals and their recorded days on the server. Progress sent without a note keeps the note already there.

### Community APIs

| Method | Endpoint | Purpose |
|---|---|---|
| PATCH | `/api/profile/about` | Name, username, bio and sharing |
| PUT, DELETE | `/api/profile/avatar` | Set or remove the picture |
| PUT | `/api/profile/comments-seen` | Mark new comments as read |
| GET | `/api/avatars/[id]` | One picture |
| GET | `/api/people/[username]/days` | Their days in a range |
| GET | `/api/people/[username]/sessions` | Their sleeps on one day |
| GET, POST | `/api/people/[username]/comments` | Read or write comments |
| DELETE | `/api/comments/[id]` | Delete a comment |
| POST | `/api/blocks` | Block whoever a profile or comment belongs to |
| DELETE | `/api/blocks/[id]` | Undo a block |
| POST | `/api/reports` | Report a profile or comment |
| PATCH | `/api/reports/[id]` | Decide on a report (moderators) |
| DELETE | `/api/hidden-profiles/[id]` | Show a hidden profile again (moderators) |

All APIs must:

- Authenticate requests.
- Validate inputs using Zod.
- Check ownership.
- Prevent overlapping sessions.
- Return consistent error structures.
- Support idempotent goal updates.

---

# PART 18 — PERFORMANCE

## 26. Optimization Requirements

### Frontend

- Prefer Server Components for data loading.
- Use Client Components only when required.
- Keep business logic outside page components.
- Memoize expensive derived data.
- Avoid unnecessary re-renders.
- Lazy-load non-critical charts.
- Keep client bundles small.
- Use targeted cache invalidation.

### Backend

- Fetch only requested date ranges.
- Avoid unnecessary full-history retrievals.
- Use proper database indexes.
- Avoid N+1 queries.
- Paginate activity histories.
- Minimize redundant network round trips.

### Database

Use PostgreSQL aggregation for the expected personal-tracking workload.

Do not introduce Redis or separate analytics services prematurely.

### Performance Targets

| Metric | Target |
|---|---|
| LCP | Under 2.5 seconds |
| INP | Under 200 ms |
| CLS | Under 0.1 |
| Typical dashboard query | Under 500 ms p95 |
| Annual heatmap | Smooth rendering and interaction |
| Responsive layouts | Mobile through desktop |

Measure production builds, not just development mode.

---

# PART 19 — TESTING AND QUALITY ASSURANCE

## 27. Automated Testing

### Unit Tests

- Sleep duration.
- Overnight date attribution.
- Timezone conversion.
- Heatmap generation.
- Leap-year alignment.
- Target completion.
- Streak calculations.
- Analytics calculations.

### Integration Tests

- Authentication.
- Sleep CRUD.
- Overlap prevention.
- Goal CRUD.
- Historical progress updates.
- RLS.
- Date-range querying.

### End-to-End Tests

1. Register and log in.
2. Log sleep.
3. Edit sleep.
4. Delete sleep.
5. Verify heatmap updates.
6. Change year/month/week.
7. Create a goal.
8. Record goal progress.
9. Edit historical entries.
10. Verify data isolation between users.

### Visual Validation

Every major screen must be checked at:

- 320px.
- 375px.
- 768px.
- 1024px.
- 1440px and above.

Use Playwright for real browser testing.

Use Hallmark and Unslop for design review, rather than trusting generated code without inspection.

---

# PART 20 — DEVELOPMENT WORKFLOW

## 28. How Claude Should Build NOCTRA

Development must happen in complete vertical slices.

### Step 1: Inspect

- Read `PRD.md`.
- Read `CLAUDE.md`.
- Inspect existing source files.
- Identify available skills.
- Check database and framework conventions.

### Step 2: Plan

- Define the implementation scope.
- Identify database changes.
- Identify reusable components.
- Decide which skills are relevant.
- Define testing requirements.

### Step 3: Design

For new major screens:
- Establish visual direction using Hallmark.
- Search for suitable existing components through 21st.dev.
- Use Hairline when an original visual interaction is appropriate.

### Step 4: Implement

- Build the UI.
- Implement backend functionality.
- Add database migrations.
- Add validation.
- Implement error and loading states.

### Step 5: Refine

- Audit meaningful screens using Unslop.
- Preserve existing product behavior.
- Remove generic or unnecessary decoration.
- Improve responsive layouts.

### Step 6: Validate

- Run TypeScript.
- Run ESLint.
- Run unit tests.
- Run relevant integration tests.
- Run production build.
- Run browser tests.
- Check accessibility and mobile behavior.

### Step 7: Deliver

Claude must summarize:

- What was implemented.
- Which files changed.
- What dependencies were added.
- What database changes were introduced.
- Which tests passed.
- Any remaining issues.

Never claim an implementation is complete when its critical functionality is still mocked or untested.

---

# PART 21 — ROADMAP

## 29. Development Phases

### Phase 1: Foundation

- Next.js initialization.
- TypeScript.
- Tailwind.
- Application shell.
- Design tokens.
- Neon.
- Authentication.
- Database migrations.
- RLS.

### Phase 2: Sleep Engine

- Sleep logging.
- Sleep CRUD.
- Duration calculations.
- Timezone handling.
- Sleep history.
- Session validation.

### Phase 3: Heatmap Engine

- Reusable heatmap.
- Year view.
- Month view.
- Week view.
- Dynamic intensity.
- Tooltips.
- Date selection.

### Phase 4: Goal Engine

- Goal creation.
- Goal management.
- Boolean tracking.
- Duration tracking.
- Count tracking.
- Independent heatmaps.
- Streaks.

### Phase 5: Analytics

- Sleep analytics.
- Goal analytics.
- Charts.
- Date filtering.
- CSV export.

### Phase 6: Design and Optimization

- Hallmark visual validation.
- Unslop refinement.
- Hairline visuals where useful.
- 21st component audits.
- Accessibility.
- Performance optimization.
- Mobile polish.

### Phase 7: Deployment

- Vercel.
- Neon production branch.
- Neon Auth trusted domains and email provider.
- Environment variables.
- Authentication redirects.
- Database migrations.
- Production RLS verification.
- CI/CD.
- Smoke tests.

---

# PART 22 — FUTURE AI FEATURES

## 30. AI Integration (Phase 2)

AI must not be part of the critical v1 workflow.

Future features:

### A. Weekly Sleep Summary

Summarize recorded sleep patterns.

### B. Pattern Detection

Identify repeated bedtime and wake-up trends.

### C. Goal Recommendations

Suggest practical improvements based on historical progress.

### D. Natural Language Sleep Logging

Example:

"I slept at 12:15 AM and woke up at 8:10 AM."

Extract the information and ask for confirmation before saving.

### E. Personal Analytics Assistant

Example queries:

- How much did I sleep on average this month?
- Which week was the most consistent?
- How consistent was my reading goal?
- How many days did I achieve my sleep target?

All insights must be based on actual database records.

AI features must be opt-in, with explicit consent before personal tracking data is sent to external model providers.

---

# PART 23 — FINAL ACCEPTANCE CRITERIA

## 31. Definition of Done

NOCTRA v1 is complete when:

- Authentication functions correctly.
- Sleep sessions can be created, edited and deleted.
- Date attribution works across midnight.
- Multiple sessions aggregate correctly.
- Overlapping sleep sessions are rejected.
- Sleep heatmaps work in all three views.
- All statistics are calculated from real data.
- Goals support all three tracking types.
- Every goal has an independent heatmap.
- Historical progress can be updated.
- RLS protects all user records.
- Mobile and desktop layouts are usable.
- Error, loading and empty states exist.
- Automated tests pass.
- The production application is deployed successfully.

## 32. Claude Agent Acceptance Criteria

The development setup is complete when:

- Hairline skills are installed.
- Unslop is configured as a project plugin.
- Hallmark is installed.
- 21st.dev is authenticated.
- The 21st skill or native Claude Code integration is available.
- `CLAUDE.md` contains the project-specific skill-selection rules.
- `PRD.md` is readable by Claude at the repository root.
- Skill installation is reproducible.
- Secrets are excluded from version control.
- A new Claude Code session can discover the project instructions.
- Claude selects relevant specialist skills during representative UI tasks.
- Final UI is tested rather than accepted based solely on code generation.

---

# FINAL PRODUCT DEFINITION

NOCTRA is a personal consistency platform.

Sleep is the primary experience. Goals make the platform extensible. Heatmaps make activity visible. Analytics provide meaningful feedback.

The Claude development environment should combine:

- Hallmark for design direction.
- Unslop for visual refinement.
- Hairline for distinctive interactive visuals.
- 21st.dev for component discovery and UI generation.
- Claude Code for architecture, implementation and integration.

The guiding principles:

**Build functionality before decoration.**

**Use design tools intelligently, not indiscriminately.**

**Build reusable systems instead of isolated screens.**

**Optimize what we measure. Never compromise data correctness for visual effects.**

**AI should improve our development workflow first, and the product experience later.**

NOCTRA v1.1 — READY TO BUILD.
