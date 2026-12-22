"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useSyncExternalStore, useTransition } from "react";

import { AmountField } from "@/components/shared/amount-field";
import { TimezoneOptions } from "@/components/shared/timezone-options";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DISPLAY_NAME_MAX, type Preferences, preferencesSchema } from "@/features/profile/schema";
import { sendChange } from "@/lib/http/send-change";

type Values = Omit<Preferences, "sleepTarget"> & { sleepTarget: number | null };
type Outcome = { ok: true } | { ok: false; message: string; field?: string };

const never = () => () => {};
/** The server and the browser may know different timezones, so the list waits for the browser. */
const useIsBrowser = () => useSyncExternalStore(never, () => true, () => false);

/** The first thing wrong, by the same rules as the server. */
function findProblem(values: Values): Extract<Outcome, { ok: false }> | null {
  const parsed = preferencesSchema.safeParse({ ...values, sleepTarget: values.sleepTarget ?? 0 });
  if (parsed.success) return null;
  const [issue] = parsed.error.issues;
  return { ok: false, message: issue.message, field: String(issue.path[0]) };
}

export function PreferencesForm({ initial }: { initial: Preferences }) {
  const id = useId();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const isBrowser = useIsBrowser();
  const [values, setValues] = useState<Values>(initial);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [isSaving, startSaving] = useTransition();
  const problem = outcome?.ok === false ? outcome : null;

  function update(change: Partial<Values>) {
    setValues((current) => ({ ...current, ...change }));
    setOutcome(null);
  }

  function fail(failure: Extract<Outcome, { ok: false }>) {
    setOutcome(failure);
    if (failure.field) formRef.current?.querySelector<HTMLElement>(`[name="${failure.field}"]`)?.focus();
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (isSaving) return;
    const wrong = findProblem(values);
    if (wrong) return fail(wrong);
    startSaving(async () => {
      const result = await sendChange("PATCH", "/api/profile", values);
      startSaving(() => {
        if (!result.ok) return fail(result);
        setOutcome(result);
        router.refresh();
      });
    });
  }

  const describe = (field: string) => ({
    "aria-invalid": problem?.field === field || undefined,
    "aria-describedby": problem?.field === field ? `${id}-problem` : `${id}-${field}-hint`,
  });
  const hint = (field: string, text: string) => (
    <p id={`${id}-${field}-hint`} className="type-label mt-1.5 text-pretty text-muted-foreground">
      {text}
    </p>
  );

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="grid gap-6">
      <div>
        <Label htmlFor={`${id}-target`}>Sleep target</Label>
        <div className="max-w-xs">
          <AmountField id={`${id}-target`} name="sleepTarget" type="duration" initial={initial.sleepTarget} isInvalid={problem?.field === "sleepTarget"} onChange={(sleepTarget) => update({ sleepTarget })} />
        </div>
        {hint("sleepTarget", "Every night is coloured against this, including the ones you already recorded.")}
      </div>
      <div>
        <Label htmlFor={`${id}-name`}>Name</Label>
        <Input id={`${id}-name`} name="name" autoComplete="name" maxLength={DISPLAY_NAME_MAX} value={values.name} onChange={(event) => update({ name: event.target.value })} {...describe("name")} />
        {hint("name", "Only you see it.")}
      </div>
      <div>
        <Label htmlFor={`${id}-timezone`}>Timezone for new sleep</Label>
        <select
          id={`${id}-timezone`}
          name="timezone"
          value={values.timezone ?? ""}
          onChange={(event) => update({ timezone: event.target.value || null })}
          className="h-11 w-full rounded-md border border-input bg-background-secondary px-3 text-base text-foreground md:text-sm"
          {...describe("timezone")}
        >
          <option value="">Same as the device I&apos;m using</option>
          {isBrowser ? <TimezoneOptions current={initial.timezone} /> : initial.timezone ? <option value={initial.timezone}>{initial.timezone.replaceAll("_", " ")}</option> : null}
        </select>
        {hint("timezone", "Nights you already recorded keep their own. You can still change it for a single night.")}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Button type="submit" aria-disabled={isSaving}>
          {isSaving ? "Saving" : "Save preferences"}
        </Button>
        <p role="status" className="type-body text-muted-foreground empty:hidden">
          {outcome?.ok ? "Saved" : null}
        </p>
        <p id={`${id}-problem`} role="alert" className="type-body text-pretty text-destructive empty:hidden">
          {problem?.message}
        </p>
      </div>
    </form>
  );
}
