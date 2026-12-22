"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { DEFAULT_SLEEP_TARGET_MINUTES, formatDuration, minutesBetween, parseTimeOfDay, toAxisSpan } from "./night";
import { NightAxis } from "./night-axis";

function describeAgainstTarget(duration: number) {
  const difference = duration - DEFAULT_SLEEP_TARGET_MINUTES;
  const target = formatDuration(DEFAULT_SLEEP_TARGET_MINUTES);
  if (difference === 0) return `Exactly the ${target} target`;
  return `${formatDuration(Math.abs(difference))} ${difference > 0 ? "over" : "under"} the ${target} target`;
}

function readNight(bedtimeValue: string, wakingValue: string) {
  const bedtime = parseTimeOfDay(bedtimeValue);
  const waking = parseTimeOfDay(wakingValue);
  if (bedtime === null || waking === null) return { error: "Enter both times to see the night." };

  const duration = minutesBetween(bedtime, waking);
  if (duration === 0) return { error: "Bedtime and waking time can't be the same." };
  return { duration, span: toAxisSpan(bedtime, duration) };
}

/** Works out a night from two times. It saves nothing, and says so. */
export function NightPreview() {
  const id = useId();
  const [bedtime, setBedtime] = useState("23:30");
  const [waking, setWaking] = useState("07:30");
  const night = readNight(bedtime, waking);
  const invalid = night.error !== undefined;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Preview a night</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Preview a night</DialogTitle>
          <DialogDescription>Try the times you slept. This is a preview, so nothing is saved.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor={`${id}-bedtime`}>Fell asleep</Label>
            <Input
              id={`${id}-bedtime`}
              type="time"
              value={bedtime}
              onChange={(event) => setBedtime(event.target.value)}
              aria-invalid={invalid}
              aria-describedby={`${id}-result`}
            />
          </div>
          <div>
            <Label htmlFor={`${id}-waking`}>Woke up</Label>
            <Input
              id={`${id}-waking`}
              type="time"
              value={waking}
              onChange={(event) => setWaking(event.target.value)}
              aria-invalid={invalid}
              aria-describedby={`${id}-result`}
            />
          </div>
        </div>

        <div id={`${id}-result`} aria-live="polite" className="mt-6 min-h-14">
          {night.error !== undefined ? (
            <p className="type-body text-destructive">{night.error}</p>
          ) : (
            <>
              <p className="type-metric">{formatDuration(night.duration)}</p>
              <p className="type-label mt-1 text-muted-foreground">
                {describeAgainstTarget(night.duration)}
                {night.span ? "" : ". Falls outside 6 PM to noon, so it isn't drawn below"}
              </p>
            </>
          )}
        </div>

        <div className="mt-4">
          <NightAxis
            variant="recorded"
            span={night.span ?? null}
            caption={night.duration === undefined ? "" : formatDuration(night.duration)}
          />
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
