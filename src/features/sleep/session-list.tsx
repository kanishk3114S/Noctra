import type { SleepSession } from "@/db/types";
import { formatIsoDate } from "@/lib/dates/local-date";

import { minutesAsleep } from "./days";
import { DeleteSession } from "./delete-session";
import { describeSession, localTimes, sessionFacts } from "./describe-session";
import { formatDuration, toAxisSpan } from "./night";
import { SleepDialog } from "./sleep-dialog";

/** History, newest first. Every row can be edited and deleted. */
export function SessionList({ sessions }: { sessions: readonly SleepSession[] }) {
  return (
    <ul>
      {sessions.map((session) => (
        <SessionRow key={session.id} session={session} />
      ))}
    </ul>
  );
}

function SessionRow({ session }: { session: SleepSession }) {
  const minutes = minutesAsleep(session);
  const { start } = localTimes(session);
  const span = toAxisSpan(start.minutes, minutes);
  const description = describeSession(session);

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-1 border-t py-4 lg:grid-cols-[13rem_minmax(0,1fr)_5.5rem_auto]">
      <div>
        <p className="type-body font-semibold">
          <time dateTime={session.sleep_date}>{formatIsoDate(session.sleep_date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</time>
        </p>
        <p className="type-data flex flex-wrap gap-x-3 text-muted-foreground">
          {sessionFacts(session).map((fact) => (
            <span key={fact}>{fact}</span>
          ))}
        </p>
      </div>
      <div aria-hidden className="relative h-5 max-lg:hidden">
        {span ? (
          <>
            <span className="absolute inset-x-0 top-1/2 border-t" />
            <span className="absolute inset-y-0 border-x-4 border-r-waking border-l-bedtime bg-heat-4" style={{ left: `${span.left}%`, width: `${span.width}%` }} />
          </>
        ) : null}
      </div>
      <p className="type-heading text-right tabular-nums">{formatDuration(minutes)}</p>
      <div className="-mr-2 flex">
        <SleepDialog session={session} iconOnly label={`Edit the ${description}`} />
        <DeleteSession id={session.id} description={description} />
      </div>
      {session.note ? <p className="type-body col-span-full mt-1 max-w-prose text-pretty wrap-anywhere whitespace-pre-line text-muted-foreground">{session.note}</p> : null}
    </li>
  );
}
