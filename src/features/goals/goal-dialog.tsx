"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Goal } from "@/db/types";

import { GoalForm } from "./goal-form";
import type { GoalInput } from "./schema";

type GoalDialogProps = {
  label: string;
  variant?: "primary" | "secondary" | "ghost";
  /** The goal to edit. Leave out to create one. */
  goal?: Goal;
  start?: Partial<GoalInput>;
};

export function GoalDialog({ label, variant = "primary", goal, start }: GoalDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant}>{label}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{goal ? "Edit goal" : "New goal"}</DialogTitle>
          <DialogDescription>{goal ? "A new target also recolours the days you already recorded." : "Something you want to do most days."}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so it always starts from fresh values. */}
        <GoalForm goal={goal} start={start} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
