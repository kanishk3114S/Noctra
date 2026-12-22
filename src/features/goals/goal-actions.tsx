"use client";

import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Goal } from "@/db/types";
import { sendChange } from "@/lib/http/send-change";

import { GoalDialog } from "./goal-dialog";

/** Edit, archive or delete one goal. Archiving keeps every day and can be undone; deleting can't. */
export function GoalActions({ goal, recordedDays }: { goal: Goal; recordedDays: number }) {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();
  const isArchived = goal.archived_at !== null;

  function toggleArchived() {
    if (isSaving) return;
    startSaving(async () => {
      const result = await sendChange("PATCH", `/api/goals/${goal.id}`, { archived: !isArchived });
      startSaving(() => {
        setProblem(result.ok ? null : result.message);
        if (result.ok) router.refresh();
      });
    });
  }

  const ArchiveIcon = isArchived ? ArchiveRestore : Archive;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <GoalDialog label="Edit" variant="secondary" goal={goal} />
      <Button variant="secondary" aria-disabled={isSaving} onClick={toggleArchived}>
        <ArchiveIcon aria-hidden strokeWidth={1.5} />
        {isArchived ? "Restore" : "Archive"}
      </Button>
      <DeleteGoal goal={goal} recordedDays={recordedDays} />
      <p role="alert" className="type-label w-full text-destructive empty:hidden">
        {problem}
      </p>
    </div>
  );
}

function DeleteGoal({ goal, recordedDays }: { goal: Goal; recordedDays: number }) {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [isDeleting, startDeleting] = useTransition();

  function confirm() {
    if (isDeleting) return;
    startDeleting(async () => {
      const result = await sendChange("DELETE", `/api/goals/${goal.id}`);
      startDeleting(() => {
        if (!result.ok) return setProblem(result.message);
        // Clears the pages kept in memory first: the list there still has this goal.
        router.refresh();
        router.replace("/goals");
      });
    });
  }

  const loss = recordedDays === 0 ? "" : ` and ${recordedDays === 1 ? "its recorded day" : `its ${recordedDays.toLocaleString("en-US")} recorded days`}`;
  return (
    <Dialog onOpenChange={() => setProblem(null)}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="hover:text-destructive" aria-label={`Delete ${goal.name}`}>
          <Trash2 aria-hidden strokeWidth={1.5} />
        </Button>
      </DialogTrigger>
      <DialogContent role="alertdialog">
        <DialogHeader className="mb-0">
          <DialogTitle>Delete this goal?</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {goal.name}
            {loss} will be gone. This can&apos;t be undone.{goal.archived_at ? null : " To stop tracking but keep the days, archive it instead."}
          </DialogDescription>
        </DialogHeader>
        <p role="alert" className="type-body mt-4 text-destructive empty:hidden">
          {problem}
        </p>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">Keep it</Button>
          </DialogClose>
          <Button variant="destructive" onClick={confirm} aria-disabled={isDeleting}>
            {isDeleting ? "Deleting" : "Delete goal"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
