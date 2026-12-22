<div align="center">

# NOCTRA

**Fill the moon, night by night.**

A sleep and personal goal tracker. Log when you slept, and each night lights one tile of your year.

![The NOCTRA landing page: a moon built from one tile per night](docs/images/landing.webp)

</div>

## What it does

- **Log a night or a nap.** Pick when you fell asleep and woke up, how it felt, and a note. Nights that cross midnight, clock changes and time zones are handled for you.
- **See your year as a moon.** One tile per day, brighter the closer you came to your target. Drag to turn it.
- **Read the calendar.** Year, month and week views. Pick any day to add, edit or delete what you slept.
- **Track goals beside your sleep.** Done or not, time spent, or a count. Each goal has its own colour, calendar and streaks, and today takes one tap.
- **Know your numbers.** Average sleep, how often you met your target, total hours and your best streak, all worked out from what you recorded.

![The overview: the year as a moon, the latest night and the year's figures](docs/images/overview.webp)

![The sleep calendar, showing a full year](docs/images/calendar-year.webp)

![A reading goal with its streaks and its own calendar](docs/images/goal.webp)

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

NOCTRA is in active development and isn't deployed yet.

| Area | State |
|---|---|
| Landing page and design system | Done |
| Accounts: sign up, log in, password reset | Done |
| Sleep logging and history | Done |
| Sleep calendar: year, month, week | Done |
| Goals, each with its own calendar | Done |
| Insights: charts, date ranges, CSV export | Next. The page shows a labelled example week |
| Editable settings and account deletion | Planned |
| Deployment | Planned |

The full specification is in [PRD.md](PRD.md).

## Built with

| | |
|---|---|
| App | Next.js 16 (App Router), React 19, strict TypeScript |
| Interface | Tailwind CSS 4, Radix UI, Lucide |
| Data | Neon Postgres, Neon Data API, Drizzle for schema and migrations |
| Accounts | Neon Managed Better Auth |
| Checks | Zod, Vitest, PGlite |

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

**4. Create the tables and start**

```bash
npm run db:migrate
npm run dev
```

Refresh the Data API schema cache in the Neon Console after a migration, then open http://localhost:3000.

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
  features/     Sleep, goals, moon, landing page, accounts, profile
  components/   Shared pieces, including the calendar
  lib/          Dates, time zones, auth and data clients
  db/           Database schema
drizzle/        Migrations
tests/          Unit, database and live Neon tests
```

## Two rules that shape the app

**A night belongs to the day you woke up.** Fall asleep on Monday at 11 PM, wake on Tuesday, and it counts for Tuesday.

**Missing isn't zero.** A day you didn't log stays hollow and never lowers your average.
