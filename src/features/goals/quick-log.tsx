"use client";

import { Check, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import type { Goal } from "@/db/types";
import { sendChange } from "@/lib/http/send-change";
import { cn } from "@/lib/utils";

import { EntryDialog } from "./entry-dialog";
import { amountProblem, formatAmount, percentOf, targetOf } from "./goal";

type QuickLogProps = {
  goal: Goal;
  today: string;
  value: number | null;
  className?: string;
  /** Draws today's progress another way. It gets the new value at once, before it is saved. */
  children?: (shown: number | null) => React.ReactNode;
};

/** Today's progress and the shortest way to add to it. */
export function QuickLog({ goal, today, value, className, children }: QuickLogProps) {
  const router = useRouter();
  const openerRef = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useOptimistic(value);
  const [isOpen, setIsOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();
  const url = `/api/goals/${goal.id}/entries/${today}`;

  function save(next: number) {
    if (isSaving) return;
    startSaving(async () => {
      setProblem(null);
      setShown(next);
      const result = await sendChange("PUT", url, { value: next });
      startSaving(() => {
        if (result.ok) router.refresh();
        else setProblem(result.message);
      });
    });
  }

  const percent = shown === null || goal.tracking_type === "boolean" ? null : percentOf(shown, targetOf(goal));
  const oneMore = (shown ?? 0) + 1;

  return (
    <div className={cn("flex flex-wrap items-center justify-end gap-x-4 gap-y-2", className)}>
      {children ? children(shown) : null}
      <p role="status" className={children ? "sr-only" : "type-body text-right tabular-nums"}>
        {shown === null ? <span className="text-muted-foreground">Not recorded</span> : formatAmount(goal, shown)}
        {percent === null ? null : <span className="text-muted-foreground">, {percent}%</span>}
      </p>
      <div className="flex gap-2">
        {goal.tracking_type === "boolean" && !shown ? (
          <Button variant="secondary" aria-label={`Mark ${goal.name} done today`} aria-disabled={isSaving} onClick={() => save(1)}>
            <Check aria-hidden strokeWidth={1.5} />
            Done
          </Button>
        ) : null}
        {goal.tracking_type === "count" && amountProblem("count", oneMore) === null ? (
          <Button variant="secondary" size="icon" aria-label={`Add one to ${goal.name}`} aria-disabled={isSaving} onClick={() => save(oneMore)}>
            <Plus aria-hidden strokeWidth={1.5} />
          </Button>
        ) : null}
        <Button ref={openerRef} variant={goal.tracking_type === "duration" && shown === null ? "secondary" : "ghost"} aria-label={`${shown === null ? "Log" : "Edit"} today for ${goal.name}`} onClick={() => setIsOpen(true)}>
          {shown === null ? "Log today" : "Edit today"}
        </Button>
      </div>
      <p role="alert" className="type-label w-full text-right text-destructive empty:hidden">
        {problem}
      </p>
      <EntryDialog goal={goal} date={isOpen ? today : null} isRecorded={shown !== null} onClose={() => setIsOpen(false)} returnFocus={() => openerRef.current?.focus()} />
    </div>
  );
}
