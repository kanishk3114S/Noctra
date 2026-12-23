import Link from "next/link";

import { HEAT_CELL } from "@/components/heatmap/heat-cell";
import { heatLevel } from "@/components/heatmap/heat-level";
import type { PersonSummary } from "@/db/types";
import { Avatar } from "@/features/profile/avatar";
import { summarizeDurations } from "@/features/sleep/days";
import { formatDuration } from "@/features/sleep/night";
import { listDates } from "@/lib/dates/calendar-period";
import { addDays, formatIsoDate } from "@/lib/dates/local-date";
import { cn } from "@/lib/utils";

/** The same window as explore_people() in drizzle/0004_community.sql. */
const DAYS = 28;
/** Sleep past this much looks the same: a full bar. */
const FULL_SHARE = 1.25;

/** Someone in Explore, with their last four weeks as bars. */
export function PersonCard({ person }: { person: PersonSummary }) {
  const { username, display_name: name, target_minutes: target, last_date: last, days } = person;
  const summary = summarizeDurations(
    days.map(({ minutes }) => minutes),
    target,
  );
  return (
    <li className="relative flex flex-col border bg-surface p-4 transition-colors hover:border-input sm:p-5">
      <div className="flex items-center gap-3">
        <Avatar id={person.avatar_id} name={name} className="size-12 text-xl" />
        <div className="min-w-0">
          <h2 className="type-heading truncate">
            {/* The whole card opens the profile. */}
            <Link href={`/people/${username}`} className="after:absolute after:inset-0">
              {name}
            </Link>
          </h2>
          <p className="type-body truncate text-muted-foreground">
            @{username}
            {person.is_you ? ", you" : null}
          </p>
        </div>
      </div>
      <p className="type-body mt-3 line-clamp-2 min-h-11.5 text-pretty wrap-anywhere text-muted-foreground">{person.bio}</p>
      {last && summary ? (
        <>
          <Bars days={days} last={last} target={target} />
          <p className="type-label mt-3 flex justify-between gap-4 tabular-nums">
            <span>{formatDuration(summary.averageMinutes)} on average</span>
            <span className="text-muted-foreground">Last recorded {formatIsoDate(last, { month: "short", day: "numeric" })}</span>
          </p>
        </>
      ) : (
        <p className="type-label mt-4 text-muted-foreground">No sleep recorded yet</p>
      )}
    </li>
  );
}

function Bars({ days, last, target }: { days: PersonSummary["days"]; last: string; target: number }) {
  const minutesOn = new Map(days.map(({ date, minutes }) => [date, minutes]));
  return (
    <div aria-hidden className="mt-4 grid h-16 grid-flow-col items-end gap-0.5 border-b">
      {listDates({ start: addDays(last, 1 - DAYS), end: last }).map((date) => {
        const minutes = minutesOn.get(date) ?? null;
        if (minutes === null) return <span key={date} className="hatched h-full" />;
        return <span key={date} className={cn("origin-bottom animate-grow-up", HEAT_CELL[heatLevel(minutes, target)])} style={{ height: `${Math.min(1, minutes / target / FULL_SHARE) * 100}%` }} />;
      })}
    </div>
  );
}
