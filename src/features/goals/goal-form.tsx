"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";

import { AmountField } from "@/components/shared/amount-field";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Goal } from "@/db/types";
import { type ChangeResult, sendChange } from "@/lib/http/send-change";
import { cn } from "@/lib/utils";

import { amountProblem, DESCRIPTION_MAX, GOAL_COLORS, GOAL_ICONS, NAME_MAX, toGoalColor, toGoalIcon, type TrackingType, UNIT_MAX } from "./goal";
import { GOAL_ICON } from "./goal-icon";
import type { GoalInput } from "./schema";

const TYPES: { value: TrackingType; label: string }[] = [
  { value: "boolean", label: "Done or not" },
  { value: "duration", label: "Time spent" },
  { value: "count", label: "A count" },
];

const CHOICE =
  "type-body grid h-11 cursor-pointer place-items-center rounded-md border border-input px-1 font-semibold transition-colors hover:border-foreground has-checked:border-primary has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring";

const BLANK: GoalInput = { name: "", description: "", icon: "target", color: "moss", trackingType: "boolean", target: null, unit: "" };

const toInput = (goal: Goal): GoalInput => ({
  name: goal.name,
  description: goal.description ?? "",
  icon: toGoalIcon(goal.icon),
  color: toGoalColor(goal.color),
  trackingType: goal.tracking_type,
  target: goal.target_value,
  unit: goal.unit ?? "",
});

/** The two mistakes worth catching before sending. The server checks everything. */
function findProblem({ name, trackingType, target }: GoalInput): { field: string; message: string } | null {
  if (!name.trim()) return { field: "name", message: "Give your goal a name." };
  if (trackingType === "boolean") return null;
  const message = target ? amountProblem(trackingType, target) : "Set a daily target above zero.";
  return message ? { field: "target", message } : null;
}

type GoalFormProps = {
  /** Present when editing. */
  goal?: Goal;
  /** What a new goal starts with. */
  start?: Partial<GoalInput>;
  onDone: () => void;
};

export function GoalForm({ goal, start, onDone }: GoalFormProps) {
  const id = useId();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<GoalInput>(() => (goal ? toInput(goal) : { ...BLANK, ...start }));
  const [failure, setFailure] = useState<Extract<ChangeResult, { ok: false }> | null>(null);
  const [isSaving, startSaving] = useTransition();

  function update(change: Partial<GoalInput>) {
    setValues((current) => ({ ...current, ...change }));
    setFailure(null);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (isSaving) return;
    const problem = findProblem(values);
    if (problem) {
      setFailure({ ok: false, ...problem });
      formRef.current?.querySelector<HTMLElement>(`[name="${problem.field}"]`)?.focus();
      return;
    }
    startSaving(async () => {
      const result = await (goal ? sendChange("PATCH", `/api/goals/${goal.id}`, values) : sendChange("POST", "/api/goals", values));
      if (!result.ok) {
        setFailure(result);
        return;
      }
      startSaving(() => {
        onDone();
        router.refresh();
        // A new goal opens at once, on its own moon.
        if (result.id) router.push(`/goals/${result.id}`);
      });
    });
  }

  const optional = <span className="font-normal text-muted-foreground">(optional)</span>;

  return (
    <form ref={formRef} onSubmit={submit} noValidate>
      <div className="grid gap-5">
        <div>
          <Label htmlFor={`${id}-name`}>Name</Label>
          <Input
            id={`${id}-name`}
            name="name"
            autoComplete="off"
            maxLength={NAME_MAX}
            placeholder="Read"
            value={values.name}
            onChange={(event) => update({ name: event.target.value })}
            aria-invalid={failure?.field === "name" || undefined}
            aria-describedby={`${id}-problem`}
          />
        </div>

        {goal ? (
          <p className="type-body text-muted-foreground">
            Measured as <span className="text-foreground">{TYPES.find(({ value }) => value === goal.tracking_type)?.label.toLowerCase()}</span>. This stays the same, so your recorded days keep their meaning.
          </p>
        ) : (
          <fieldset>
            <legend className="type-label mb-1.5 font-semibold">How you measure it</legend>
            <div className="grid grid-cols-3 gap-2">
              {TYPES.map(({ value, label }) => (
                <label key={value} className={CHOICE}>
                  <input type="radio" name="trackingType" value={value} checked={values.trackingType === value} onChange={() => update({ trackingType: value, target: null })} className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {values.trackingType === "boolean" ? null : (
          <div className={cn("grid gap-4", values.trackingType === "count" && "grid-cols-2")}>
            <div role={values.trackingType === "duration" ? "group" : undefined} aria-labelledby={values.trackingType === "duration" ? `${id}-target-label` : undefined}>
              <Label id={`${id}-target-label`} htmlFor={`${id}-target`}>
                Daily target
              </Label>
              <AmountField
                key={values.trackingType}
                id={`${id}-target`}
                name="target"
                type={values.trackingType}
                initial={values.target}
                isInvalid={failure?.field === "target"}
                onChange={(target) => update({ target })}
              />
            </div>
            {values.trackingType === "count" ? (
              <div>
                <Label htmlFor={`${id}-unit`}>Unit {optional}</Label>
                <Input id={`${id}-unit`} name="unit" autoComplete="off" maxLength={UNIT_MAX} placeholder="problems" value={values.unit} onChange={(event) => update({ unit: event.target.value })} />
              </div>
            ) : null}
          </div>
        )}

        <fieldset>
          <legend className="type-label mb-1.5 font-semibold">Colour</legend>
          <div className="grid grid-cols-6 gap-2">
            {GOAL_COLORS.map((color) => (
              <label key={color} data-goal-color={color} className={CHOICE}>
                <input type="radio" name="color" value={color} checked={values.color === color} onChange={() => update({ color })} className="sr-only" />
                <span className="sr-only">{color}</span>
                <span aria-hidden className="flex overflow-hidden rounded-sm">
                  <span className="h-5 w-2 bg-heat-2" />
                  <span className="h-5 w-2 bg-heat-3" />
                  <span className="h-5 w-2 bg-heat-4" />
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="type-label mb-1.5 font-semibold">Icon</legend>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
            {GOAL_ICONS.map((name) => {
              const { icon: Icon, label } = GOAL_ICON[name];
              return (
                <label key={name} className={CHOICE}>
                  <input type="radio" name="icon" value={name} checked={values.icon === name} onChange={() => update({ icon: name })} className="sr-only" />
                  <span className="sr-only">{label}</span>
                  <Icon aria-hidden className="size-5" strokeWidth={1.5} />
                </label>
              );
            })}
          </div>
        </fieldset>

        <div>
          <Label htmlFor={`${id}-description`}>Why it matters {optional}</Label>
          <textarea
            id={`${id}-description`}
            name="description"
            rows={2}
            maxLength={DESCRIPTION_MAX}
            value={values.description}
            onChange={(event) => update({ description: event.target.value })}
            className="block w-full resize-y rounded-md border border-input bg-background-secondary px-3 py-2.5 text-base text-foreground md:text-sm"
          />
        </div>
      </div>

      <p id={`${id}-problem`} role="alert" className="type-body mt-5 text-pretty text-destructive empty:hidden">
        {failure?.message}
      </p>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">Cancel</Button>
        </DialogClose>
        <Button type="submit" aria-disabled={isSaving}>
          {isSaving ? "Saving" : goal ? "Save changes" : "Create goal"}
        </Button>
      </DialogFooter>
    </form>
  );
}
