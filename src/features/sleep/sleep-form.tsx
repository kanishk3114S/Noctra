"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatIsoDate } from "@/lib/dates/local-date";
import { formatClock, MINUTES_PER_HOUR } from "@/lib/dates/minutes";
import { type LocalTime, toLocalTime } from "@/lib/dates/time-zone";
import { type ChangeResult, sendChange } from "@/lib/http/send-change";
import { cn } from "@/lib/utils";

import { formatDuration, toAxisSpan } from "./night";
import { NightAxis } from "./night-axis";
import { NOTE_MAX } from "./note";
import { QUALITY_LABELS } from "./quality";
import { resolveSession } from "./resolve-session";
import type { SleepValues } from "./sleep-values";

/** Longer than this is usually a mixed-up AM and PM. Allowed, but worth a second look. */
const UNUSUALLY_LONG = 15 * MINUTES_PER_HOUR;

const TYPES = [
  { value: "main", label: "Night" },
  { value: "nap", label: "Nap" },
] as const;

const CHOICE =
  "type-body flex h-10 cursor-pointer items-center justify-center rounded-md border border-input px-1 font-semibold transition-colors hover:border-foreground pointer-coarse:h-11";

const formatMoment = ({ date, minutes }: LocalTime) => `${formatIsoDate(date, { weekday: "short", month: "short", day: "numeric" })}, ${formatClock(minutes)}`;

function listTimezones(current: string): string[] {
  const names = Intl.supportedValuesOf("timeZone");
  // Browsers may report an older name, such as Asia/Calcutta, that the list leaves out.
  return names.includes(current) ? names : [current, ...names];
}

type SleepFormProps = {
  /** Present when editing. */
  sessionId?: string;
  initial: () => SleepValues;
  onDone: () => void;
};

export function SleepForm({ sessionId, initial, onDone }: SleepFormProps) {
  const id = useId();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(initial);
  const [now, setNow] = useState(() => new Date());
  const [choosingTimezone, setChoosingTimezone] = useState(false);
  const [failure, setFailure] = useState<Extract<ChangeResult, { ok: false }> | null>(null);
  const [isSaving, startSaving] = useTransition();

  const session = resolveSession(values, now);
  const problemField = session.ok ? failure?.field : session.field;

  function update(change: Partial<SleepValues>) {
    setValues((current) => ({ ...current, ...change }));
    setNow(new Date());
    setFailure(null);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (isSaving) return;
    if (!session.ok) {
      formRef.current?.querySelector<HTMLElement>(`[name="${session.field}"]`)?.focus();
      return;
    }
    startSaving(async () => {
      const result = await (sessionId ? sendChange("PATCH", `/api/sleep-sessions/${sessionId}`, values) : sendChange("POST", "/api/sleep-sessions", values));
      if (!result.ok) {
        setFailure(result);
        return;
      }
      onDone();
      router.refresh();
    });
  }

  const timeField = (name: "sleepDate" | "bedtime" | "waking", label: string, props: React.ComponentProps<"input">) => (
    <div className={name === "sleepDate" ? "col-span-2" : undefined}>
      <Label htmlFor={`${id}-${name}`}>{label}</Label>
      <Input
        id={`${id}-${name}`}
        name={name}
        value={values[name]}
        onChange={(event) => update({ [name]: event.target.value })}
        aria-invalid={problemField === name || undefined}
        aria-describedby={`${id}-result`}
        {...props}
      />
    </div>
  );

  return (
    <form ref={formRef} onSubmit={submit} noValidate>
      <div className="grid grid-cols-2 gap-4">
        {timeField("sleepDate", "Morning you woke up", { type: "date", max: toLocalTime(now, values.timezone).date })}
        {timeField("bedtime", "Fell asleep", { type: "time" })}
        {timeField("waking", "Woke up", { type: "time" })}
      </div>

      <div id={`${id}-result`} aria-live="polite" className="mt-5 min-h-19">
        {session.ok ? (
          <>
            <p className="type-metric">{formatDuration(session.minutes)}</p>
            <p className="type-body mt-1 text-pretty text-muted-foreground tabular-nums">
              {formatMoment(toLocalTime(session.startAt, values.timezone))} to {formatMoment(toLocalTime(session.endAt, values.timezone))}
              {session.minutes >= UNUSUALLY_LONG ? <span className="block text-waking">That&apos;s a long one. Check AM and PM.</span> : null}
            </p>
          </>
        ) : (
          <p className="type-body text-pretty text-destructive">{session.message}</p>
        )}
      </div>

      {values.type === "main" ? (
        <div className="mt-3">
          <NightAxis
            variant="recorded"
            span={session.ok ? toAxisSpan(toLocalTime(session.startAt, values.timezone).minutes, session.minutes) : null}
            caption={session.ok ? formatDuration(session.minutes) : ""}
          />
        </div>
      ) : null}

      <div className="mt-6 grid gap-5">
        <fieldset>
          <legend className="type-label mb-1.5 font-semibold">Kind</legend>
          <div className="grid grid-cols-2 gap-2">
            {TYPES.map(({ value, label }) => (
              <label key={value} className={cn(CHOICE, "has-checked:border-primary has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring")}>
                <input type="radio" name="type" value={value} checked={values.type === value} onChange={() => update({ type: value })} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div role="group" aria-labelledby={`${id}-quality`}>
          <p id={`${id}-quality`} className="type-label mb-1.5 font-semibold">
            How it felt <span className="font-normal text-muted-foreground">(optional)</span>
          </p>
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {QUALITY_LABELS.map((label, index) => {
              const rating = index + 1;
              const chosen = values.quality === rating;
              return (
                <button key={label} type="button" aria-pressed={chosen} onClick={() => update({ quality: chosen ? null : rating })} className={cn(CHOICE, "aria-pressed:border-primary aria-pressed:text-primary")}>
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <Label htmlFor={`${id}-note`}>
            Note <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <textarea
            id={`${id}-note`}
            rows={2}
            maxLength={NOTE_MAX}
            value={values.note}
            onChange={(event) => update({ note: event.target.value })}
            className="block w-full resize-y rounded-md border border-input bg-background-secondary px-3 py-2.5 text-base text-foreground md:text-sm"
          />
        </div>

        {choosingTimezone ? (
          <div>
            <Label htmlFor={`${id}-timezone`}>Timezone you slept in</Label>
            <select
              id={`${id}-timezone`}
              autoFocus
              value={values.timezone}
              onChange={(event) => update({ timezone: event.target.value })}
              className="h-11 w-full rounded-md border border-input bg-background-secondary px-3 text-base text-foreground md:text-sm"
            >
              {listTimezones(values.timezone).map((name) => (
                <option key={name} value={name}>
                  {name.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p className="type-body text-muted-foreground">
            Times are in {values.timezone.replaceAll("_", " ")}.{" "}
            <button type="button" onClick={() => setChoosingTimezone(true)} className="py-1 text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground">
              Change
            </button>
          </p>
        )}
      </div>

      <p role="alert" className="type-body mt-5 text-pretty text-destructive empty:hidden">
        {failure?.message}
      </p>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">Cancel</Button>
        </DialogClose>
        <Button type="submit" aria-disabled={isSaving}>
          {isSaving ? "Saving" : "Save sleep"}
        </Button>
      </DialogFooter>
    </form>
  );
}
