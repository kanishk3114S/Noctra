import type { SleepSession } from "@/db/types";
import { formatIsoDate } from "@/lib/dates/local-date";
import { cn } from "@/lib/utils";

import { groupByDay, placeInWindow, type SleepBlock, toBlocks, trackWindow } from "./day-track";
import { minutesAsleep } from "./days";
import { DeleteSession } from "./delete-session";
import { describeSession, sessionFacts } from "./describe-session";
import { formatDuration } from "./night";
import { SleepDialog } from "./sleep-dialog";

const ROW = "grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-1 lg:grid-cols-[13rem_minmax(0,1fr)_5.5rem_5rem]";

/** History, newest day first. Every sleep can be edited and deleted. */
export function SessionList({ sessions }: { sessions: readonly SleepSession[] }) {
  return (
    <ul>
      {groupByDay(sessions).map((day) => (
        <Day key={day.sessions[0].id} {...day} />
      ))}
    </ul>
  );
}

/** One line for the day, and one more per sleep when there were several. */
function Day({ date, sessions }: { date: string; sessions: readonly SleepSession[] }) {
  const blocks = toBlocks(sessions);
  const title = <time dateTime={date}>{formatIsoDate(date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</time>;
  if (sessions.length === 1) {
    return (
      <li className="border-t py-4">
        <Sleep session={sessions[0]} title={title} strip={<Strip blocks={blocks} />} />
      </li>
    );
  }
  return (
    <li className="border-t py-4">
      <div className={ROW}>
        <div>
          <p className="type-body font-semibold">{title}</p>
          <p className="type-data text-muted-foreground">{sessions.length} sleeps</p>
        </div>
        <Strip blocks={blocks} />
        <p className="type-heading text-right tabular-nums">{formatDuration(blocks.reduce((sum, { minutes }) => sum + minutes, 0))}</p>
        <span />
      </div>
      <ul className="mt-2 border-l border-input pl-4">
        {blocks.map(({ id, gap }) => {
          const session = sessions.find((candidate) => candidate.id === id);
          return session ? (
            <li key={id} className="py-1">
              <Sleep session={session} gap={gap} />
            </li>
          ) : null;
        })}
      </ul>
    </li>
  );
}

/** The day drawn small, on the same hours as the full track. */
function Strip({ blocks }: { blocks: readonly SleepBlock[] }) {
  const span = trackWindow(blocks);
  return (
    <div aria-hidden className="relative h-5 max-lg:hidden">
      <span className="absolute inset-x-0 top-1/2 border-t" />
      {blocks.map(({ id, isNap, start, end }) => (
        <span key={id} className={cn("absolute inset-y-0 border-x-4 border-r-waking border-l-bedtime", isNap ? "bg-heat-3" : "bg-heat-4")} style={placeInWindow(span, start, end)} />
      ))}
    </div>
  );
}

function Sleep({ session, title, strip, gap = null }: { session: SleepSession; title?: React.ReactNode; strip?: React.ReactNode; gap?: number | null }) {
  const description = describeSession(session);
  const [clock, ...facts] = sessionFacts(session);
  return (
    <div className={cn(ROW, !strip && "lg:grid-cols-[minmax(0,1fr)_5.5rem_5rem]")}>
      <div>
        {title ? <p className="type-body font-semibold">{title}</p> : null}
        <p className={cn("flex flex-wrap gap-x-3 text-muted-foreground", title ? "type-data" : "type-body tabular-nums")}>
          <span className={title ? undefined : "text-foreground"}>{clock}</span>
          {facts.map((fact) => (
            <span key={fact}>{fact}</span>
          ))}
          {gap === null ? null : <span>after a {formatDuration(gap)} gap</span>}
        </p>
      </div>
      {strip}
      <p className={cn("text-right tabular-nums", title ? "type-heading" : "type-body")}>{formatDuration(minutesAsleep(session))}</p>
      <div className="-mr-2 flex">
        <SleepDialog session={session} iconOnly label={`Edit the ${description}`} />
        <DeleteSession id={session.id} description={description} />
      </div>
      {session.note ? <p className="type-body col-span-full mt-1 max-w-prose text-pretty wrap-anywhere whitespace-pre-line text-muted-foreground">{session.note}</p> : null}
    </div>
  );
}
