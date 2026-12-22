"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { SleepSession } from "@/db/types";
import { formatIsoDate } from "@/lib/dates/local-date";
import { deviceTimezone } from "@/lib/dates/time-zone";
import { useJson } from "@/lib/http/use-json";

import { minutesAsleep } from "./days";
import { DeleteSession } from "./delete-session";
import { describeSession, localTimes, sessionFacts } from "./describe-session";
import { describeAgainstTarget, formatDuration, toAxisSpan } from "./night";
import { NightAxis } from "./night-axis";
import { SleepForm } from "./sleep-form";
import { newSleepOn, toValues } from "./sleep-values";

type DayDialogProps = {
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

type Editing = { session?: SleepSession; type: SleepSession["session_type"] };

function Day({ date, minutes, target, timezone, onClose }: Omit<DayDialogProps, "date" | "returnFocus"> & { date: string }) {
  const [editing, setEditing] = useState<Editing | null>(minutes === null ? { type: "main" } : null);
  const title = formatIsoDate(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  if (editing) {
    const { session, type } = editing;
    return (
      <>
        <DialogHeader>
          <DialogTitle>{session ? "Edit sleep" : "Log sleep"}</DialogTitle>
          <DialogDescription>{title}</DialogDescription>
        </DialogHeader>
        <SleepForm
          sessionId={session?.id}
          initial={() => (session ? toValues(session) : newSleepOn(date, type, new Date(), timezone ?? deviceTimezone()))}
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
  if (!sessions) {
    return (
      <div role={error ? "alert" : "status"} className="type-body min-h-40 text-muted-foreground">
        <p>{error ?? "Loading this day"}</p>
        {error ? (
          <Button variant="secondary" className="mt-3" onClick={retry}>
            Try again
          </Button>
        ) : null}
      </div>
    );
  }

  const hasNight = sessions.some(({ session_type }) => session_type === "main");
  return (
    <>
      <ul>
        {sessions.map((session) => (
          <DaySession key={session.id} session={session} onEdit={() => onEdit({ session, type: session.session_type })} onDeleted={onClose} />
        ))}
      </ul>
      <Button variant="secondary" className="mt-2 w-full" onClick={() => onEdit({ type: hasNight ? "nap" : "main" })}>
        {hasNight ? "Add a nap" : "Add the night"}
      </Button>
    </>
  );
}

function DaySession({ session, onEdit, onDeleted }: { session: SleepSession; onEdit: () => void; onDeleted: () => void }) {
  const minutes = minutesAsleep(session);
  const span = session.session_type === "main" ? toAxisSpan(localTimes(session).start.minutes, minutes) : null;
  const description = describeSession(session);
  return (
    <li className="border-t py-4">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="type-heading tabular-nums">{formatDuration(minutes)}</p>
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
      {span ? (
        <div className="mt-3">
          <NightAxis variant="recorded" span={span} caption={formatDuration(minutes)} />
        </div>
      ) : null}
      {session.note ? <p className="type-body mt-3 text-pretty wrap-anywhere whitespace-pre-line text-muted-foreground">{session.note}</p> : null}
    </li>
  );
}
