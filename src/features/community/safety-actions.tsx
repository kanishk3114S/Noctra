"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { sendChange } from "@/lib/http/send-change";

import { DETAILS_MAX, REPORT_REASONS, type ReportReason, type SafetyTarget } from "./safety";

/** A small text button for actions that shouldn't compete with what people wrote. */
export const QUIET_ACTION = "type-label py-1 text-muted-foreground underline decoration-input underline-offset-4 hover:text-foreground";

type SafetyActionsProps = {
  target: SafetyTarget;
  name: string;
  /** "button" on a profile, "text" under a comment. */
  look: "button" | "text";
  /** Runs once the person is out of sight. */
  onBlocked?: () => void;
};

/** Report and block, for a profile or for whoever wrote a comment. */
export function SafetyActions({ target, name, look, onBlocked }: SafetyActionsProps) {
  const subject = target.commentId === null ? "profile" : "comment";
  const trigger = (label: string, about: string) =>
    look === "button" ? (
      <Button variant="secondary">{label}</Button>
    ) : (
      <button type="button" className={QUIET_ACTION} aria-label={about}>
        {label}
      </button>
    );
  return (
    <>
      <Dialog>
        <DialogTrigger asChild>{trigger("Report", `Report ${name}'s ${subject}`)}</DialogTrigger>
        <DialogContent>
          <ReportForm target={target} name={name} subject={subject} />
        </DialogContent>
      </Dialog>
      <Dialog>
        <DialogTrigger asChild>{trigger("Block", `Block ${name}`)}</DialogTrigger>
        <DialogContent role="alertdialog">
          <BlockForm target={target} name={name} onBlocked={onBlocked} />
        </DialogContent>
      </Dialog>
    </>
  );
}

const REASON =
  "type-body flex min-h-11 cursor-pointer items-center rounded-md border border-input px-3 font-semibold transition-colors hover:border-foreground has-checked:border-primary has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring";

/** Mounted only while its dialog is open, so it always starts empty. */
function ReportForm({ target, name, subject }: { target: SafetyTarget; name: string; subject: "profile" | "comment" }) {
  const id = useId();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);
  const [isSending, startSending] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (isSending) return;
    if (reason === null) {
      setProblem("Choose what is wrong.");
      return;
    }
    startSending(async () => {
      const result = await sendChange("POST", "/api/reports", { ...target, reason, details });
      startSending(() => {
        setProblem(result.ok ? null : result.message);
        setIsSent(result.ok);
      });
    });
  }

  if (isSent) {
    return (
      <div role="status">
        <DialogHeader>
          <DialogTitle>Report sent</DialogTitle>
          <DialogDescription className="text-pretty wrap-anywhere">Thank you. A moderator will read it. If you don&apos;t want to see {name} at all, you can block them too.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button autoFocus>Done</Button>
          </DialogClose>
        </DialogFooter>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      <DialogHeader>
        <DialogTitle>Report this {subject}</DialogTitle>
        <DialogDescription className="text-pretty wrap-anywhere">A moderator reads it, together with a copy of the {subject}. {name} isn&apos;t told.</DialogDescription>
      </DialogHeader>
      <fieldset aria-describedby={`${id}-problem`}>
        <legend className="type-label mb-1.5 font-semibold">What is wrong?</legend>
        <div className="grid gap-2">
          {REPORT_REASONS.map(({ value, label }) => (
            <label key={value} className={REASON}>
              <input
                type="radio"
                name="reason"
                value={value}
                checked={reason === value}
                onChange={() => {
                  setReason(value);
                  setProblem(null);
                }}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor={`${id}-details`} className="type-label mt-5 mb-1.5 block font-semibold">
        Anything to add? <span className="font-normal text-muted-foreground">Optional</span>
      </label>
      <textarea
        id={`${id}-details`}
        rows={2}
        maxLength={DETAILS_MAX}
        value={details}
        onChange={(event) => setDetails(event.target.value)}
        className="block w-full resize-y rounded-md border border-input bg-background-secondary px-3 py-2.5 text-base text-foreground md:text-sm"
      />
      <p id={`${id}-problem`} role="alert" className="type-label mt-3 text-destructive empty:hidden">
        {problem}
      </p>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">Cancel</Button>
        </DialogClose>
        <Button type="submit" aria-disabled={isSending}>
          {isSending ? "Sending" : "Send report"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function BlockForm({ target, name, onBlocked }: Pick<SafetyActionsProps, "target" | "name" | "onBlocked">) {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [isBlocking, startBlocking] = useTransition();

  function block() {
    if (isBlocking) return;
    startBlocking(async () => {
      const result = await sendChange("POST", "/api/blocks", target);
      startBlocking(() => {
        if (!result.ok) {
          setProblem(result.message);
          return;
        }
        // Their profile is gone for this person now, so leave it.
        if (target.username !== null) router.push("/explore");
        router.refresh();
        onBlocked?.();
      });
    });
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="wrap-anywhere">Block {name}?</DialogTitle>
        <DialogDescription className="text-pretty">
          You won&apos;t see each other&apos;s profiles or comments, and what they wrote on your profile is hidden from everyone. They aren&apos;t told. You can undo this in Settings.
        </DialogDescription>
      </DialogHeader>
      <p role="alert" className="type-label text-destructive empty:hidden">
        {problem}
      </p>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary">Cancel</Button>
        </DialogClose>
        <Button variant="destructive" aria-disabled={isBlocking} onClick={block}>
          {isBlocking ? "Blocking" : "Block"}
        </Button>
      </DialogFooter>
    </>
  );
}
