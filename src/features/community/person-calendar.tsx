"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Person, PersonSession } from "@/db/types";
import { DayLoading } from "@/features/sleep/day-dialog";
import type { SleepDay } from "@/features/sleep/days";
import { describeAgainstTarget, formatDuration } from "@/features/sleep/night";
import { type OpenDay, SleepCalendar } from "@/features/sleep/sleep-calendar";
import { formatIsoDate } from "@/lib/dates/local-date";
import { useJson } from "@/lib/http/use-json";

import { PersonDay } from "./person-day";

/** Someone's sleep calendar, to look at. */
export function PersonCalendar({ person, days, firstYear }: { person: Person; days: readonly SleepDay[]; firstYear: number }) {
  return (
    <SleepCalendar
      days={days}
      firstYear={firstYear}
      target={person.target_minutes}
      daysUrl={`/api/people/${person.username}/days`}
      renderDay={(day) => <PersonDayDialog person={person} {...day} />}
    />
  );
}

function PersonDayDialog({ person, date, minutes, onClose, returnFocus }: OpenDay & { person: Person }) {
  return (
    <Dialog open={date !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      {date ? (
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus();
          }}
        >
          <DialogHeader className={minutes === null ? "mb-0" : undefined}>
            <DialogTitle>{formatIsoDate(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</DialogTitle>
            <DialogDescription>{minutes === null ? "Nothing recorded" : `${formatDuration(minutes)} of sleep. ${describeAgainstTarget(minutes, person.target_minutes)}`}</DialogDescription>
          </DialogHeader>
          {minutes === null ? null : <LoadedDay key={date} person={person} date={date} />}
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

function LoadedDay({ person, date }: { person: Person; date: string }) {
  const { data, error, retry } = useJson<PersonSession[]>(`/api/people/${person.username}/sessions?date=${date}`);
  return data ? <PersonDay person={person} sessions={data} /> : <DayLoading error={error} retry={retry} />;
}
