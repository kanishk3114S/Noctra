"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { sendChange } from "@/lib/http/send-change";

/** Asks first: a deleted sleep can't be brought back. */
export function DeleteSession({ id, description, onDeleted }: { id: string; description: string; onDeleted?: () => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isDeleting, startDeleting] = useTransition();

  function confirm() {
    if (isDeleting) return;
    startDeleting(async () => {
      const result = await sendChange("DELETE", `/api/sleep-sessions/${id}`);
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      setOpen(false);
      onDeleted?.();
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setMessage(null);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="hover:text-destructive" aria-label={`Delete the ${description}`}>
          <Trash2 aria-hidden strokeWidth={1.5} />
        </Button>
      </DialogTrigger>
      <DialogContent role="alertdialog">
        <DialogHeader className="mb-0">
          <DialogTitle>Delete this sleep?</DialogTitle>
          <DialogDescription>The {description}. This can&apos;t be undone.</DialogDescription>
        </DialogHeader>
        <p role="alert" className="type-body mt-4 text-destructive empty:hidden">
          {message}
        </p>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">Keep it</Button>
          </DialogClose>
          <Button variant="destructive" onClick={confirm} aria-disabled={isDeleting}>
            {isDeleting ? "Deleting" : "Delete sleep"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
