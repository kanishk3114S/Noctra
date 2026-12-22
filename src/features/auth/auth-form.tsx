"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { AuthFormState } from "./actions";

export type AuthField = {
  name: string;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  hint?: string;
};

type AuthFormProps = {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  fields: AuthField[];
  submitLabel: string;
  pendingLabel: string;
  /** Red for a form that deletes something. */
  submitVariant?: React.ComponentProps<typeof Button>["variant"];
  /** Sent with the form but not shown, such as a reset token. */
  hidden?: Record<string, string>;
  /** A way out, shown under the submit button. */
  cancel?: React.ReactNode;
};

export function AuthForm({ action, fields, submitLabel, pendingLabel, submitVariant, hidden = {}, cancel }: AuthFormProps) {
  const [state, formAction, isPending] = useActionState(action, { status: "idle" });

  if (state.status === "done") {
    return (
      <p role="status" className="type-body text-pretty">
        {state.message}
      </p>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {fields.map(({ name, label, hint, ...input }) => {
        const error = state.fieldErrors?.[name]?.[0];
        const detail = error ?? hint;
        return (
          <div key={name}>
            <Label htmlFor={name}>{label}</Label>
            <Input
              id={name}
              name={name}
              required
              defaultValue={state.values?.[name]}
              aria-invalid={error ? true : undefined}
              aria-describedby={detail ? `${name}-detail` : undefined}
              {...input}
            />
            {detail ? (
              <p id={`${name}-detail`} className={`type-label mt-1.5 ${error ? "text-destructive" : "text-muted-foreground"}`}>
                {detail}
              </p>
            ) : null}
          </div>
        );
      })}
      <p role="alert" className="type-body text-destructive empty:hidden">
        {state.message}
      </p>
      <Button type="submit" variant={submitVariant} disabled={isPending}>
        {isPending ? pendingLabel : submitLabel}
      </Button>
      {cancel}
    </form>
  );
}
