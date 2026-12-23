# NOCTRA

A premium sleep and personal goal tracker. Next.js App Router, strict TypeScript, Tailwind CSS v4, Neon (Postgres, Managed Better Auth, Data API), Drizzle.

@AGENTS.md

`PRD.md` is the source of truth for the product. **Read it before implementing a significant feature.** If it conflicts with a skill or a general habit, the PRD wins. If the user's current request conflicts with the PRD, follow the user and say so.

## Current phase

Done: landing page, design system, app shell, empty app screens, authentication, database schema with migrations and RLS, sleep logging (add, edit, delete, history, dashboard), the heatmap engine (year, month, week, day dialog), goals (create, log, archive, delete, streaks, a calendar each), settings (sleep target, name, timezone, password, account deletion), insights (charts, date ranges, goals beside sleep, CSV export), deployment (Vercel, every push to `main`), profiles, Explore, comments, blocking and reports. New work only when asked, one vertical slice at a time.

- `/` is the public landing page. It is static; only the moon, the example week and the goal demo run in the browser.
- Example data (`example-year.ts`, `example-week.ts`, the goal demo) is always labelled as an example on screen. Insights shows the example week only to someone who has recorded nothing.
- `src/proxy.ts` protects every route that is not in its public list. Call `requireUser()` as well wherever user data is read or written.
- Without the Neon values in `.env.local`, app routes redirect to `/login`, which says sign-in is not set up.

## Commands

```bash
npm run dev          # http://localhost:3000
npm run lint
npm run typecheck
npm test             # Unit tests, plus migrations and RLS on local Postgres (simulated Neon roles)
npm run test:neon    # The same guarantees against a real Neon branch; needs .env.local
npm run db:generate  # Write a migration after changing src/db/schema.ts
npm run db:migrate   # Apply migrations to the branch in DATABASE_URL_UNPOOLED
npm run build
```

Run lint, typecheck, tests and build before calling work finished. Fix errors; never silence them. Check UI changes in a real browser at 320, 375, 768, 1024 and 1440px.

This Next.js version has changes your training data may miss. Read the matching guide in `node_modules/next/dist/docs/` before using a Next.js API. `cacheComponents` is on: reading cookies, headers or the current time in a Server Component needs a `<Suspense>` boundary.

## Skills

Before each significant UI task, decide which skills fit, and use only those. **Never run every skill on every task.** Backend-only work uses none of them.

| Skill | Use it for | Not for |
|---|---|---|
| `hallmark` | Visual direction for a **new major screen** | Small edits, single components |
| `unslop:unslop` | Auditing and refining a screen **already built** | Redesigning a screen that works |
| `hairline-create` | A custom interactive illustration (landing hero, onboarding) | Cards, forms, heatmap cells |
| `hairline-adopt` | Making an existing SVG interactive | New drawings |
| 21st.dev | Finding a real component before writing a complex one | Replacing our design system |

Order for a new major screen:

1. `hallmark` sets the direction. Dashboards and tools use its **app screen** rules, not its marketing page rules.
2. Search 21st.dev if a component would save real work.
3. Implement the working screen.
4. `unslop` audits it, then refine.
5. Verify in the browser.

Hallmark and Unslop overlap: never let both rewrite one screen in the same pass. A redesign must keep behaviour, routes, handlers, form submissions and data connections.

### 21st.dev

- The project plugin `21st@21st` provides the MCP server and the skill. The global CLI (`21st`) covers terminal use. Do **not** also run `21st skills install`; it would duplicate the skill.
- Sign in: `/mcp` for the plugin, `21st login` for the CLI. CI reads `API_KEY_21ST` from a secret store.
- Search is free. Reading component code is metered and `create` spends AI credits, so ask before generating.
- Before adding a component: read its source, review its dependencies, check its types, replace its colours with our tokens, check it on a phone, and confirm it works. Never invent component IDs.

These are developer tools. None of them ship in the app bundle.

## Design: Fill the Moon

One night lights one tile. A year is a moon of tiles; laid flat, it is the heatmap. Tokens live in `src/app/globals.css`; never hardcode a colour, font or shadow in a component.

- **Colour has a job.** Moonlight (`primary`) is sleep, the main action and the current selection. Blue (`bedtime`) is falling asleep. Apricot (`waking`) is waking up, and today. `heat-0` to `heat-5` is share of target. Everything else is neutral.
- **Goals bring their own hue.** `data-goal-color` repaints `heat-1` to `heat-5` for whatever is inside it. Add a colour there and in `GOAL_COLORS`, clear of bedtime blue and waking apricot.
- **Not recorded is hollow or `hatched`.** Never use hatching as decoration.
- **Light heat scale:** greys up to three quarters of the target, then blue, then yellows. White and grey are the majority on purpose. Text on a tile uses `text-heat-text-*`.
- **Spaces:** sleep and each goal are pages of the same shape under `(app)/(spaces)`, joined by `SpaceSwitcher`. `YearMoon` carries over between them.
- **A day with several sleeps** is drawn by `DayTimeline`, with the gaps between. Its maths is in `sleep/day-track.ts`.
- **Signatures:** the moon (`features/moon`) for a year, the night axis (`features/sleep/night-axis.tsx`) for one night, 6 PM to noon. Reuse them; don't draw new ones.
- `data-sky` repaints a section. That element must also set `bg-background text-foreground`.
- Lexend (`font-display`) for headings and large figures, Hanken Grotesk for the rest, tabular figures for times. Use the `type-*` utilities for sizes.
- Panels are square with corner brackets. Depth comes from surface steps and hairlines. No glows, glass or hue gradients.
- No uppercase tracked labels, no emoji icons. Lucide icons only, 1.5 stroke.
- Motion shows a state change. Animate only opacity and transform, and respect `prefers-reduced-motion`. Anything that keeps moving needs a pause button.
- Charts are our own HTML marks inside `ColumnChart` (`features/insights`), not a chart library. Both sleep charts share the selected day.
- Pages enter with `stagger` on the container of their regions, or `animate-rise` on a lone one. Charts and meters grow with `animate-grow-up` and `animate-grow-across`. Don't add another entrance.
- `Panel` is the one card, `StatStrip` the one stat row, `EmptyState` the one empty state, `heatLevel` the one intensity rule, `Heatmap` the one calendar people use (sleep and goals). `YearCalendar` is only its still drawing for the landing page.

## Engineering rules

- Strict TypeScript. No `any`, no unexplained casts or suppressions.
- Organise by feature: `src/features/<feature>` owns its logic and UI. `src/components` holds shared pieces, `src/lib` holds framework-free helpers and clients.
- One implementation of each rule. Date, duration, streak and target logic lives in one tested function, never inside a component.
- Server Components by default. Add `"use client"` to the smallest component that needs it. Avoid `useEffect` for anything that can be derived.
- No unnecessary dependencies, and no unnecessary client-side JavaScript.
- No hardcoded or invented data, and no controls that do nothing. If something isn't available yet, leave it out or say so plainly.
- Every region that loads data has loading, empty, error and success states.
- Create files when they have content. No empty scaffolding.
- Test every important feature. Preserve existing behaviour when changing a screen.

## Data rules

- A night belongs to the **local date the user woke up**.
- Missing is not zero. An unlogged day and a recorded zero must look different and count differently.
- Store real timestamps plus the IANA timezone. Never compute a saved duration from clock times; `minutesBetween` is for the preview only.
- The server does not know the user's local date. Use `useLocalToday` in the browser. `profiles.timezone` is null unless someone chose one in settings; new sleep then starts in the device's timezone. Never fill it in for them.
- `resolveSession` is the one rule for turning typed times into timestamps; the form and the API both call it. `src/lib/dates/time-zone.ts` does the timezone maths.
- Changes go through Route Handlers wrapped in `respondToChange` (origin, session, error handling). Pages read through `sleep/sessions.ts` and `goals/goals.ts`, wrapped in `attempt` so one failed region never breaks the page. The browser reads only what a page can't know up front (an older year, one day) with `useJson`.
- Clock times are averaged by `averageClock`, straight through midnight. Never average minutes after midnight directly.
- Any read that can pass 1000 rows uses `readAll`. CSV text goes through `toCsv`, which stops spreadsheets running it as a formula.
- Pages open from browser memory. A page's loader starts with `"use cache: private"` and `cacheLife("personal")`, inside `attempt`, and links to app pages use `prefetch`. Never use plain `"use cache"` for personal data: that is shared between people. Never decide a change from a cached read.
- Every save must call `router.refresh()`: it clears all remembered pages. Without it, other pages keep showing the old data. `KeepFresh` covers other devices, `ForgetPages` wipes the tab after logging out.
- A goal's `tracking_type` never changes: recorded values would lose their meaning. Durations are whole minutes, done or not is 1 or 0. `amountProblem` is the one rule for what a goal can hold.
- User data goes through `getDataApi()`, which sends the user's JWT so RLS applies. `DATABASE_URL*` is the owner role, bypasses RLS, and is for migrations only: never import it into `src/`.
- Account deletion is the database function `delete_account()`, because Neon Auth has no endpoint for it. It takes no arguments, so the verified token alone says who is deleted. A new user-owned table must cascade from `profiles` to be covered.
- Refresh the Data API schema cache in the Neon Console after a migration.
- What people see of each other comes only from the functions in `drizzle/0004_community.sql` and `0006_block_report.sql`, read through `community/people.ts` and `moderation.ts`. Row policies stay owner-only. A new shared field is added there, never by loosening a policy. `visible_profile` is the one rule for who can be seen, `comment_shows` for which comments. Anything new that shows people to each other must use them, or it leaks past a block.
- Moderators are rows in `moderators`, added by hand in Neon. The database functions check for one themselves; hiding a button is never the protection.
- Every user-owned table has Row Level Security for select, insert, update and delete. Never trust a user ID sent by the browser. Validate every API input with Zod.

## Secrets

Real values go in `.env.local`, which is ignored by Git. Never put a secret or service-role key in a `NEXT_PUBLIC_` variable, in client code, in logs or in a commit.
