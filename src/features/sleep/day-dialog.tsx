"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { SleepSession } from "@/db/types";
import { formatIsoDate } from "@/lib/dates/local-date";
import { deviceTimezone } from "@/lib/dates/time-zone";
import { useJson } from "@/lib/http/use-json";

import { BlockMark, DayTimeline, GapRow } from "./day-timeline";
import { toBlocks } from "./day-track";
import { minutesAsleep } from "./days";
import { DeleteSession } from "./delete-session";
import { describeSession, sessionFacts } from "./describe-session";
import { describeAgainstTarget, formatDuration } from "./night";
import { SleepForm } from "./sleep-form";
import { newSleepOn, toValues } from "./sleep-values";

export type DayDialogProps = {
  /** The picked date, or null while closed. */
  date: string | null;
  /** Total sleep that day. Null when nothing is recorded. */
  minutes: number | null;
  target: number;
  /** Chosen in settings. Without one, new sleep starts in the device's timezone. */
  timezone?: string | null;
  onClose: () => void;
  /** Puts the keyboard back on the day it came from. */
  returnFocus: () => void;
};

/** Opens a day from the heatmap, PRD 7.4. An empty day goes straight to the form. */
export function DayDialog({ date, minutes, target, timezone, onClose, returnFocus }: DayDialogProps) {
  return (
    <Dialog open={date !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      {date ? (
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus();
          }}
        >
          <Day key={date} date={date} minutes={minutes} target={target} timezone={timezone} onClose={onClose} />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

type Editing = {
  session?: SleepSession;
  type: SleepSession["session_type"];
  /** Where the last sleep of the day ended, in minutes after midnight. */
  after?: number;
};

function Day({ date, minutes, target, timezone, onClose }: Omit<DayDialogProps, "date" | "returnFocus"> & { date: string }) {
  const [editing, setEditing] = useState<Editing | null>(minutes === null ? { type: "main" } : null);
  const title = formatIsoDate(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  if (editing) {
    const { session, type, after } = editing;
    return (
      <>
        <DialogHeader>
          <DialogTitle>{session ? "Edit sleep" : "Log sleep"}</DialogTitle>
          <DialogDescription>{title}</DialogDescription>
        </DialogHeader>
        <SleepForm
          sessionId={session?.id}
          initial={() => (session ? toValues(session) : newSleepOn(date, type, new Date(), timezone ?? deviceTimezone(), after))}
          onDone={onClose}
        />
      </>
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{minutes === null ? "Nothing recorded" : `${formatDuration(minutes)} of sleep. ${describeAgainstTarget(minutes, target)}`}</DialogDescription>
      </DialogHeader>
      <Sessions date={date} onEdit={setEditing} onClose={onClose} />
    </>
  );
}

function Sessions({ date, onEdit, onClose }: { date: string; onEdit: (next: Editing) => void; onClose: () => void }) {
  const { data: sessions, error, retry } = useJson<SleepSession[]>(`/api/sleep-sessions?date=${date}`);
  if (!sessions) return <DayLoading error={error} retry={retry} />;
  return <LoadedSessions sessions={sessions} onEdit={onEdit} onClose={onClose} />;
}

/** Holds the space of a day while it is read, or offers to read it again. */
export function DayLoading({ error, retry }: { error?: string; retry: () => void }) {
  return (
    <div role={error ? "alert" : "status"} className="type-body min-h-64 text-muted-foreground">
      <p>{error ?? "Loading this day"}</p>
      {error ? (
        <Button variant="secondary" className="mt-3" onClick={retry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

function LoadedSessions({ sessions, onEdit, onClose }: { sessions: readonly SleepSession[]; onEdit: (next: Editing) => void; onClose: () => void }) {
  const [active, setActive] = useState<string | null>(null);
  const blocks = useMemo(() => toBlocks(sessions), [sessions]);
  const hasNight = sessions.some(({ session_type }) => session_type === "main");
  return (
    <>
      {blocks.length > 0 ? <DayTimeline blocks={blocks} active={active} onActive={setActive} /> : null}
      <ul className="mt-4">
        {blocks.map((block) => {
          const session = sessions.find(({ id }) => id === block.id);
          if (!session) return null;
          return [
            block.gap === null ? null : <GapRow key={`${block.id}-gap`} minutes={block.gap} />,
            <DaySession key={block.id} session={session} onEdit={() => onEdit({ session, type: session.session_type })} onDeleted={onClose} onActive={setActive} />,
          ];
        })}
      </ul>
      <Button variant="secondary" className="mt-4 w-full" onClick={() => onEdit({ type: hasNight ? "nap" : "main", after: blocks.at(-1)?.end })}>
        {hasNight ? "Add another sleep" : "Add the night"}
      </Button>
    </>
  );
}

type DaySessionProps = { session: SleepSession; onEdit: () => void; onDeleted: () => void; onActive: (id: string | null) => void };

function DaySession({ session, onEdit, onDeleted, onActive }: DaySessionProps) {
  const description = describeSession(session);
  return (
    <li onPointerEnter={() => onActive(session.id)} onPointerLeave={() => onActive(null)} className="py-1.5">
      <div className="flex items-center gap-3">
        <BlockMark isNap={session.session_type === "nap"} />
        <div className="min-w-0 flex-1">
          <p className="type-heading tabular-nums">{formatDuration(minutesAsleep(session))}</p>
          <p className="type-data flex flex-wrap gap-x-3 text-muted-foreground">
            {sessionFacts(session).map((fact) => (
              <span key={fact}>{fact}</span>
            ))}
          </p>
        </div>
        <Button variant="secondary" aria-label={`Edit the ${description}`} onClick={onEdit}>
          Edit
        </Button>
        <DeleteSession id={session.id} description={description} onDeleted={onDeleted} />
      </div>
      {session.note ? <p className="type-body mt-1 ml-6 text-pretty wrap-anywhere whitespace-pre-line text-muted-foreground">{session.note}</p> : null}
    </li>
  );
}
