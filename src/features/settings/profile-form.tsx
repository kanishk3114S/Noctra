"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { type AboutInput, aboutSchema, BIO_MAX, USERNAME_MAX } from "@/features/profile/about";
import { DISPLAY_NAME_MAX } from "@/features/profile/schema";
import { sendChange } from "@/lib/http/send-change";
import { cn } from "@/lib/utils";

type Failure = { ok: false; message: string; field?: string };

const CHOICES = [
  { isPublic: false, label: "Private", detail: "Only you see anything here." },
  { isPublic: true, label: "Public", detail: "Anyone signed in to NOCTRA can open your profile." },
];

const SHARES = [
  { name: "sharesNotes", label: "Share notes on sleep", detail: "The words you write on a night or nap, including older ones." },
  { name: "sharesGoals", label: "Share goals", detail: "Active goals and their last weeks. Never their notes or description." },
  { name: "allowsComments", label: "Allow comments", detail: "People can leave advice. You can remove any of it." },
] as const;

/** Who you are, and what others may see of it. */
export function ProfileForm({ initial }: { initial: AboutInput }) {
  const id = useId();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(initial);
  const [outcome, setOutcome] = useState<{ ok: true } | Failure | null>(null);
  const [isSaving, startSaving] = useTransition();
  const problem = outcome?.ok === false ? outcome : null;

  function update(change: Partial<AboutInput>) {
    setValues((current) => ({ ...current, ...change }));
    setOutcome(null);
  }

  function fail(failure: Failure) {
    setOutcome(failure);
    if (failure.field) formRef.current?.querySelector<HTMLElement>(`[name="${failure.field}"]`)?.focus();
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (isSaving) return;
    const parsed = aboutSchema.safeParse(values);
    if (!parsed.success) {
      const [issue] = parsed.error.issues;
      return fail({ ok: false, message: issue.message, field: String(issue.path[0]) });
    }
    startSaving(async () => {
      const result = await sendChange("PATCH", "/api/profile/about", values);
      startSaving(() => {
        if (!result.ok) return fail(result);
        setOutcome({ ok: true });
        router.refresh();
      });
    });
  }

  const describe = (field: string) => ({
    "aria-invalid": problem?.field === field || undefined,
    "aria-describedby": problem?.field === field ? `${id}-problem` : `${id}-${field}-hint`,
  });
  const savedName = initial.username;

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="grid grid-cols-1 gap-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${id}-name`}>Name</Label>
          <Input id={`${id}-name`} name="name" autoComplete="name" maxLength={DISPLAY_NAME_MAX} value={values.name} onChange={(event) => update({ name: event.target.value })} {...describe("name")} />
          <p id={`${id}-name-hint`} className="type-label mt-1.5 text-muted-foreground">
            Also shown beside comments you write.
          </p>
        </div>
        <div>
          <Label htmlFor={`${id}-username`}>Username</Label>
          <Input
            id={`${id}-username`}
            name="username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={USERNAME_MAX}
            value={values.username}
            onChange={(event) => update({ username: event.target.value.toLowerCase() })}
            {...describe("username")}
          />
          <p id={`${id}-username-hint`} className="type-label mt-1.5 text-muted-foreground">
            Letters, numbers and underscores.
          </p>
        </div>
      </div>
      <div>
        <Label htmlFor={`${id}-bio`}>
          Bio <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <textarea
          id={`${id}-bio`}
          name="bio"
          rows={3}
          maxLength={BIO_MAX}
          value={values.bio}
          onChange={(event) => update({ bio: event.target.value })}
          className="block w-full resize-y rounded-md border border-input bg-background-secondary px-3 py-2.5 text-base text-foreground md:text-sm"
          {...describe("bio")}
        />
        <p id={`${id}-bio-hint`} className="type-label mt-1.5 text-right text-muted-foreground tabular-nums">
          {values.bio.length} of {BIO_MAX}
        </p>
      </div>

      <fieldset>
        <legend className="type-label mb-1.5 font-semibold">Who can see your profile</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CHOICES.map(({ isPublic, label, detail }) => (
            <label
              key={label}
              className="flex cursor-pointer gap-3 border border-input p-4 transition-colors hover:bg-surface-raised has-checked:border-primary has-checked:bg-surface-raised has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input type="radio" name="isPublic" checked={values.isPublic === isPublic} onChange={() => update({ isPublic })} className="mt-1 size-4 shrink-0 accent-primary outline-none" />
              <span>
                <span className="type-body block font-semibold">{label}</span>
                <span className="type-label block text-pretty text-muted-foreground">{detail}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className={cn("border-t", !values.isPublic && "hidden")}>
        <p className="type-body py-4 text-pretty text-muted-foreground">
          A public profile shows your name, picture, bio, sleep target, and every sleep with its times and how it felt. Your email and timezone are never shown.
        </p>
        {SHARES.map(({ name, label, detail }) => (
          <label key={name} className="flex cursor-pointer items-center justify-between gap-6 border-t py-3.5">
            <span>
              <span className="type-body block font-semibold">{label}</span>
              <span className="type-label block text-pretty text-muted-foreground">{detail}</span>
            </span>
            <Switch checked={values[name]} onChange={(event) => update({ [name]: event.target.checked })} />
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Button type="submit" aria-disabled={isSaving}>
          {isSaving ? "Saving" : "Save profile"}
        </Button>
        {savedName ? (
          <Link href={`/people/${savedName}`} prefetch className="type-body underline decoration-input underline-offset-4 hover:decoration-foreground">
            See your profile
          </Link>
        ) : null}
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
