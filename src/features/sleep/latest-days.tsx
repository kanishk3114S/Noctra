"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { Panel } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import type { SleepSession } from "@/db/types";
import { formatIsoDate } from "@/lib/dates/local-date";
import { cn } from "@/lib/utils";

import { BlockMark, DayTimeline, DayTotal, GapRow } from "./day-timeline";
import { groupByDay, type SleepBlock, toBlocks } from "./day-track";
import { describeSession, sessionFacts } from "./describe-session";
import { describeAgainstTarget, formatDuration } from "./night";
import { SleepDialog } from "./sleep-dialog";
import { plural } from "./year-stats";

/** "2 sleeps with 1h 20m between them" */
export function describeSplit(blocks: readonly SleepBlock[]): string | null {
  if (blocks.length < 2) return null;
  const gaps = blocks.reduce((sum, { gap }) => sum + (gap ?? 0), 0);
  return `${plural(blocks.length, "sleep")} with ${formatDuration(gaps)} between them`;
}

/** The latest recorded days, one at a time, each with every sleep in it, PRD 5.3. `sessions` are whole days, newest first. */
export function LatestDays({ sessions, target }: { sessions: readonly SleepSession[]; target: number }) {
  const days = useMemo(() => groupByDay(sessions), [sessions]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  // A day that was deleted is no longer there to show.
  const index = Math.max(0, days.findIndex(({ date }) => date === chosen));
  const day = days[index];
  const blocks = useMemo(() => toBlocks(day.sessions), [day]);
  const minutes = blocks.reduce((sum, block) => sum + block.minutes, 0);
  const split = describeSplit(blocks);

  const step = (by: number) => {
    const next = days.at(index + by);
    return {
      variant: "ghost" as const,
      size: "icon" as const,
      "aria-disabled": index + by < 0 || !next,
      className: "aria-disabled:pointer-events-none aria-disabled:opacity-40",
      onClick: () => {
        if (index + by < 0 || !next) return;
        setChosen(next.date);
        setActive(null);
      },
    };
  };

  return (
    <Panel aria-labelledby="latest-sleep-title">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div aria-live="polite">
          <h2 id="latest-sleep-title" className="type-heading">
            <time dateTime={day.date}>{formatIsoDate(day.date, { weekday: "long", month: "long", day: "numeric" })}</time>
          </h2>
          <p className="type-body text-muted-foreground">{index === 0 ? "Your latest day" : `${plural(index, "recorded day")} before your latest`}</p>
        </div>
        {days.length > 1 ? (
          <div className="-mt-1.5 -mr-2 flex shrink-0">
            <Button aria-label="Recorded day before" {...step(1)}>
              <ChevronLeft aria-hidden strokeWidth={1.5} />
            </Button>
            <Button aria-label="Recorded day after" {...step(-1)}>
              <ChevronRight aria-hidden strokeWidth={1.5} />
            </Button>
          </div>
        ) : null}
      </div>
      <p className="type-metric">{formatDuration(minutes)}</p>
      <p className="type-body mt-1 mb-4 text-pretty text-muted-foreground tabular-nums">
        {describeAgainstTarget(minutes, target)}
        {split ? `. ${split}` : null}
      </p>
      <div key={day.date} className="animate-fade-in">
        <DayTotal blocks={blocks} target={target} active={active} />
        <div className="mt-3">
          <DayTimeline blocks={blocks} active={active} onActive={setActive} />
        </div>
        <ul className="mt-4">
          {blocks.map((block) => {
            const session = day.sessions.find(({ id }) => id === block.id);
            if (!session) return null;
            return [
              block.gap === null ? null : <GapRow key={`${block.id}-gap`} minutes={block.gap} />,
              <li
                key={block.id}
                onPointerEnter={() => setActive(block.id)}
                onPointerLeave={() => setActive(null)}
                className={cn("-mx-2 flex items-center gap-3 px-2 transition-colors", active === block.id && "bg-surface-raised")}
              >
                <BlockMark isNap={block.isNap} />
                <p className="type-body flex min-w-0 flex-1 flex-wrap gap-x-3 py-1.5 tabular-nums">
                  {sessionFacts(session).map((fact, place) => (
                    <span key={fact} className={place === 0 ? undefined : "text-muted-foreground"}>
                      {fact}
                    </span>
                  ))}
                </p>
                <span className="type-body font-semibold tabular-nums">{formatDuration(block.minutes)}</span>
                <SleepDialog session={session} iconOnly label={`Edit the ${describeSession(session)}`} />
              </li>,
            ];
          })}
        </ul>
      </div>
    </Panel>
  );
}
