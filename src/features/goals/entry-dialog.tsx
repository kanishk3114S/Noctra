"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import { AmountField } from "@/components/shared/amount-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { Goal, GoalEntry } from "@/db/types";
import { NOTE_MAX } from "@/features/sleep/note";
import { formatIsoDate } from "@/lib/dates/local-date";
import { type ChangeResult, sendChange } from "@/lib/http/send-change";
import { useJson } from "@/lib/http/use-json";

import { amountProblem, describeTarget } from "./goal";

const CHOICES = [
  { value: 1, label: "Done" },
  { value: 0, label: "Not done" },
];

type EntryDialogProps = {
  goal: Goal;
  /** The day to record, or null while closed. */
  date: string | null;
  isRecorded: boolean;
  onClose: () => void;
  /** Puts the keyboard back where the dialog was opened from. */
  returnFocus: () => void;
};

/** Records, changes or clears one day of a goal, PRD 7.4. */
export function EntryDialog({ goal, date, isRecorded, onClose, returnFocus }: EntryDialogProps) {
  return (
    <Dialog open={date !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      {date ? (
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{goal.name}</DialogTitle>
            <DialogDescription>
              {formatIsoDate(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}. {describeTarget(goal)}.
            </DialogDescription>
          </DialogHeader>
          {isRecorded ? <RecordedDay goal={goal} date={date} onClose={onClose} /> : <EntryForm goal={goal} date={date} entry={null} onClose={onClose} />}
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

/** Waits for the saved day, so its note is never overwritten unseen. */
function RecordedDay({ goal, date, onClose }: { goal: Goal; date: string; onClose: () => void }) {
  const { data: entry, error, retry } = useJson<GoalEntry | null>(`/api/goals/${goal.id}/entries/${date}`);
  if (entry !== undefined) return <EntryForm goal={goal} date={date} entry={entry} onClose={onClose} />;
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

function EntryForm({ goal, date, entry, onClose }: { goal: Goal; date: string; entry: GoalEntry | null; onClose: () => void }) {
  const id = useId();
  const router = useRouter();
  const [value, setValue] = useState<number | null>(() => entry?.value ?? (goal.tracking_type === "boolean" ? 1 : null));
  const [note, setNote] = useState(entry?.note ?? "");
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();
  const url = `/api/goals/${goal.id}/entries/${date}`;

  function send(change: () => Promise<ChangeResult>) {
    if (isSaving) return;
    startSaving(async () => {
      const result = await change();
      if (!result.ok) {
        setProblem(result.message);
        return;
      }
      onClose();
      router.refresh();
    });
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const wrong = value === null ? "Enter an amount. Zero counts as a recorded miss." : amountProblem(goal.tracking_type, value);
    if (wrong) {
      setProblem(wrong);
      document.getElementById(`${id}-value`)?.focus();
      return;
    }
    send(() => sendChange("PUT", url, { value, note }));
  }

  return (
    <form onSubmit={submit} noValidate>
      {goal.tracking_type === "boolean" ? (
        <div role="group" aria-label="How it went" className="grid grid-cols-2 gap-2">
          {CHOICES.map((choice) => (
            <Button key={choice.value} variant="secondary" aria-pressed={value === choice.value} onClick={() => setValue(choice.value)} className="aria-pressed:border-primary aria-pressed:text-primary">
              {choice.label}
            </Button>
          ))}
        </div>
      ) : (
        <div role={goal.tracking_type === "duration" ? "group" : undefined} aria-labelledby={goal.tracking_type === "duration" ? `${id}-label` : undefined}>
          <Label id={`${id}-label`} htmlFor={`${id}-value`}>
            {goal.tracking_type === "duration" ? "Time spent" : "How many"}
          </Label>
          <AmountField
            id={`${id}-value`}
            name="value"
            type={goal.tracking_type}
            initial={value}
            unit={goal.unit ?? undefined}
            isInvalid={problem !== null}
            onChange={(next) => {
              setValue(next);
              setProblem(null);
            }}
          />
        </div>
      )}

      <div className="mt-5">
        <Label htmlFor={`${id}-note`}>
          Note <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <textarea
          id={`${id}-note`}
          rows={2}
          maxLength={NOTE_MAX}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="block w-full resize-y rounded-md border border-input bg-background-secondary px-3 py-2.5 text-base text-foreground md:text-sm"
        />
      </div>

      <p role="alert" className="type-body mt-5 text-pretty text-destructive empty:hidden">
        {problem}
      </p>
      <DialogFooter>
        {entry ? (
          <Button variant="ghost" className="sm:mr-auto" aria-disabled={isSaving} onClick={() => send(() => sendChange("DELETE", url))}>
            Clear this day
          </Button>
        ) : null}
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" aria-disabled={isSaving}>
          {isSaving ? "Saving" : "Save"}
        </Button>
      </DialogFooter>
    </form>
  );
}
