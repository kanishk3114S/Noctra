# NOCTRA

A premium sleep and personal goal tracker. Next.js App Router, strict TypeScript, Tailwind CSS v4, Supabase.

@AGENTS.md

`PRD.md` is the source of truth for the product. **Read it before implementing a significant feature.** If it conflicts with a skill or a general habit, the PRD wins. If the user's current request conflicts with the PRD, follow the user and say so.

## Current phase

Phase 0 is done: app shell, design system, Supabase clients, empty dashboard. Not built yet: authentication, database migrations and RLS, sleep CRUD, the heatmap engine, goals, analytics, the landing page. Work on them only when asked, one vertical slice at a time.

- `/` redirects to `/dashboard` until the landing page exists.
- App routes are **not protected yet**. They hold no user data. Protect them in the authentication phase, before any real data is shown.
- Session refresh (`src/proxy.ts`) arrives with authentication. `src/lib/supabase/server.ts` depends on it.

## Commands

```bash
npm run dev          # http://localhost:3000
npm run lint
npm run typecheck
npm test             # Vitest unit tests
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

## Design: Midnight Analytics Studio

Calm, exact, tactile. Tokens live in `src/app/globals.css`; never hardcode a colour, font or shadow in a component.

- **Colour has a job.** Blue (`bedtime`) is falling asleep. Amber (`waking`) is waking up. Mint (`primary`) is the main action, the current selection, and progress against a target. Everything else is neutral.
- **Signature:** the night axis (`features/sleep/night-axis.tsx`), one night from 6 PM to noon. Reuse it wherever a single night is shown.
- Geist Sans for text. Geist Mono for durations, times and metrics, always with tabular figures.
- Use the `type-*` utilities for text sizes. Weights 400 and 500.
- Depth comes from surface steps and hairlines. No glows, glass, hue gradients or nested cards.
- No uppercase tracked labels, no emoji icons. Lucide icons only, 1.5 stroke.
- Motion shows a state change. Animate only opacity and transform, and respect `prefers-reduced-motion`.
- `Panel` is the one card, `StatStrip` the one stat row, `EmptyState` the one empty state.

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
- The server does not know the user's local date. Use `useLocalToday` until profiles store a timezone.
- Every user-owned table has Row Level Security for select, insert, update and delete. Never trust a user ID sent by the browser. Validate every API input with Zod.

## Secrets

Real values go in `.env.local`, which is ignored by Git. Never put a secret or service-role key in a `NEXT_PUBLIC_` variable, in client code, in logs or in a commit.
