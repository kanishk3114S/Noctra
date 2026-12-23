<div align="center">

# NOCTRA

**Fill the moon, night by night.**

A sleep and personal goal tracker. Log when you slept, and each night lights one tile of your year.

**[Open NOCTRA](https://noctra-opal.vercel.app)**

![The NOCTRA landing page: a moon built from one tile per night](docs/images/landing.webp)

</div>

## What it does

- **Log a night or a nap.** Pick when you fell asleep and woke up, how it felt, and a note. Nights that cross midnight, clock changes and time zones are handled for you.
- **See your year as a moon.** One tile per day, brighter the closer you came to your target. Drag to turn it.
- **Read the calendar.** Year, month and week views. Pick any day to add, edit or delete what you slept.
- **See every sleep in a day.** Slept in pieces? The day is drawn as a track with each sleep and the gaps between, and slides when it is long.
- **Track goals beside your sleep.** Done or not, time spent, or a count. Each goal opens as a NOCTRA of its own, with its own moon, calendar and streaks, one tab away from sleep.
- **Share it, or don't.** Your profile is private until you make it public. Choose whether to share notes and goals, and whether to take comments.
- **Explore.** See how other people sleep, read the notes they share and leave advice on a night.
- **Block and report.** Two people who are blocked never meet: no profile, no comments, in either direction. Reports go to a moderator, with a copy of what was said.
- **Know your numbers.** Average sleep, how often you met your target, total hours and your best streak, all worked out from what you recorded.
- **Spot the pattern.** Insights charts when you sleep and for how long, over any dates you choose, with your goals beside it. Download everything as CSV.
- **Light or dark.** Follow your device or choose a theme. The moon, calendars and goal colours change with it.

![The overview: the year as a moon, the latest night and the year's figures](docs/images/overview.webp)

![The same overview in the light theme](docs/images/overview-light.webp)

![The sleep calendar, showing a full year](docs/images/calendar-year.webp)

![A reading goal with its own moon, streaks and last 14 days](docs/images/goal.webp)

![A public profile: a person's year, picture, bio and latest days](docs/images/profile.webp)

![Insights: the figures for 30 days and a chart of when you sleep](docs/images/insights.webp)

| Month view | Logging a night |
|---|---|
| ![A month of sleep, with hours on each day](docs/images/calendar-month.webp) | ![The form for logging sleep](docs/images/log-sleep.webp) |

<p align="center">
  <img src="docs/images/phone-overview.webp" width="300" alt="The overview on a phone">
  &nbsp;&nbsp;
  <img src="docs/images/phone-calendar.webp" width="300" alt="The month calendar on a phone">
</p>

<p align="center"><sub>These are real screens of the app, filled with example data.</sub></p>

## Status

NOCTRA is live at [noctra-opal.vercel.app](https://noctra-opal.vercel.app). Everything described above works today. Password emails still come from Neon's shared address; a custom one needs its own domain.

The full specification is in [PRD.md](PRD.md).

## Built with

| | |
|---|---|
| App | Next.js 16 (App Router), React 19, strict TypeScript |
| Interface | Tailwind CSS 4, Radix UI, Lucide |
| Data | Neon Postgres, Neon Data API, Drizzle for schema and migrations |
| Accounts | Neon Managed Better Auth |
| Hosting | Vercel, in the same region as the database |
| Checks | Zod, Vitest, PGlite, GitHub Actions |

## How your data stays yours

```mermaid
flowchart LR
  B[Browser] -->|"HTTP-only session cookie"| N[Next.js server]
  N -->|"Signed token for this user"| D[Neon Data API]
  D -->|"Row Level Security"| P[(Postgres)]
```

- The database itself decides who sees a row. Every table with user data has Row Level Security for reading, adding, changing and deleting.
- The app never uses the database owner's password. That is for migrations and tests only.
- The browser never receives a database credential, and a user ID sent by the browser is never trusted.
- Public profiles don't loosen any of that. Other people's sleep comes only from database functions that check the profile is public and return chosen columns, never an email or a timezone.
- The tests include one user trying to read, change and delete another user's sleep and goals, and failing.

## Run it yourself

You need Node.js 22 or newer and a free [Neon](https://neon.com) project.

**1. Get the code**

```bash
git clone https://github.com/kanishk3114S/Noctra.git
cd Noctra
npm install
```

**2. Set up Neon**

In the Neon Console, on the branch you want to use, turn on **Auth**, then the **Data API** with Neon Auth as its provider.

**3. Add your settings**

Copy `.env.example` to `.env.local` and fill it in. Git ignores `.env.local`; keep it that way.

| Variable | What it is |
|---|---|
| `DATABASE_URL` | Pooled connection string. Tests only |
| `DATABASE_URL_UNPOOLED` | Direct connection string. Migrations only |
| `NEON_AUTH_BASE_URL` | Auth URL from the Neon Console |
| `NEON_AUTH_COOKIE_SECRET` | Your own random value, at least 32 characters |
| `NEON_DATA_API_URL` | Data API URL, ending in `/rest/v1` |
| `NEXT_PUBLIC_SITE_URL` | Optional. The public address, for link previews and the sitemap |

**4. Create the tables and start**

```bash
npm run db:migrate
npm run dev
```

Refresh the Data API schema cache in the Neon Console after a migration, then open http://localhost:3000.

## Deploy your own

1. **Database.** On your production Neon branch, turn on Auth and the Data API, run `npm run db:migrate` against it, then refresh the Data API schema cache.
2. **Vercel.** Import the repository and add `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `NEON_DATA_API_URL` and `NEXT_PUBLIC_SITE_URL` for Production. Never add `DATABASE_URL`: the app doesn't need it, and it bypasses the access rules.
3. **Address.** Add your site's address to the trusted domains in Neon Auth, and turn off localhost for that branch.

After that, every push to `main` goes live. GitHub Actions runs lint, types, tests and a build on each push and pull request.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app for development |
| `npm run build` | Make a production build |
| `npm run lint` | Check code style |
| `npm run typecheck` | Check types |
| `npm test` | Unit tests, plus migrations and access rules on a local Postgres |
| `npm run test:neon` | Access rules and API routes on your real Neon branch. Creates test users and removes them afterwards, so never point it at production |
| `npm run db:generate` | Write a migration after a schema change |
| `npm run db:migrate` | Apply migrations |

## Where things are

```text
src/
  app/          Pages and API routes
  features/     Sleep, goals, insights, community, moon, landing page, accounts, settings
  components/   Shared pieces, including the calendar
  lib/          Dates, time zones, auth and data clients
  db/           Database schema
drizzle/        Migrations
tests/          Unit, database and live Neon tests
```

## Two rules that shape the app

**A night belongs to the day you woke up.** Fall asleep on Monday at 11 PM, wake on Tuesday, and it counts for Tuesday.

**Missing isn't zero.** A day you didn't log stays hollow and never lowers your average.
