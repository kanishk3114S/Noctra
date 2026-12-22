"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { SleepSession } from "@/db/types";
import { deviceTimezone } from "@/lib/dates/time-zone";

import { SleepForm } from "./sleep-form";
import { lastNight, toValues } from "./sleep-values";

type SleepDialogProps = {
  label: string;
  variant?: "primary" | "secondary";
  /** The sleep to edit. Leave out to log a new one. */
  session?: SleepSession;
  /** Chosen in settings. Without one, new sleep starts in the device's timezone. */
  timezone?: string | null;
  /** Shows a pencil, and keeps the label for screen readers. */
  iconOnly?: boolean;
};

export function SleepDialog({ label, variant = "primary", session, timezone, iconOnly = false }: SleepDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {iconOnly ? (
          <Button variant="ghost" size="icon" aria-label={label}>
            <Pencil aria-hidden strokeWidth={1.5} />
          </Button>
        ) : (
          <Button variant={variant}>{label}</Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{session ? "Edit sleep" : "Log sleep"}</DialogTitle>
          <DialogDescription>{session ? "Change anything, then save." : "Starts with last night. Set the times you slept."}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so it always starts from fresh values. */}
        <SleepForm
          sessionId={session?.id}
          initial={() => (session ? toValues(session) : lastNight(new Date(), timezone ?? deviceTimezone()))}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
