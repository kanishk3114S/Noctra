"use client";

import { Check, Minus, Plus, X } from "lucide-react";
import { useId, useState } from "react";

import { HEAT_CELL } from "@/components/heatmap/heat-cell";
import { heatLevel } from "@/components/heatmap/heat-level";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Entry = number | null;

type RowProps = {
  name: string;
  kind: string;
  value: Entry;
  target: number;
  /** What the value means in words, once there is one. */
  summary: string;
  onClear: () => void;
  children: React.ReactNode;
};

function Row({ name, kind, value, target, summary, onClear, children }: RowProps) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-4 border-t py-5 lg:grid-cols-[minmax(0,1fr)_17rem_12.5rem]">
      <div>
        <h3 className="type-heading">{name}</h3>
        <p className="type-body text-muted-foreground">{kind}</p>
      </div>
      <div className="col-span-2 row-start-2 lg:col-span-1 lg:row-start-auto">{children}</div>
      <div className="flex items-center gap-3 max-lg:col-start-2 max-lg:row-start-1">
        <span aria-hidden className={cn("size-11 shrink-0 rounded-md transition-colors duration-200", HEAT_CELL[heatLevel(value, target)], value === null && "hatched")} />
        <div className="w-28">
          <p role="status" className="type-body tabular-nums">
            {value === null ? "Not recorded" : summary}
          </p>
          <button
            type="button"
            onClick={onClear}
            disabled={value === null}
            className="type-label py-0.5 text-muted-foreground underline underline-offset-4 hover:text-foreground disabled:no-underline disabled:opacity-55"
          >
            Clear
          </button>
        </div>
      </div>
    </li>
  );
}

const WORKOUT_CHOICES = [
  { value: 1, label: "Done", icon: Check },
  { value: 0, label: "Not today", icon: X },
];

/** One goal of each tracking type, PRD 8.2, to try out. It saves nothing. */
export function GoalSampler() {
  const id = useId();
  const [workout, setWorkout] = useState<Entry>(1);
  const [reading, setReading] = useState<Entry>(20);
  const [problems, setProblems] = useState<Entry>(null);

  return (
    <ul className="border-b">
      <Row name="Work out" kind="Done or not" value={workout} target={1} summary={workout ? "Done" : "Recorded, 0%"} onClear={() => setWorkout(null)}>
        <div role="group" aria-label="Work out" className="flex gap-2">
          {WORKOUT_CHOICES.map(({ value, label, icon: Icon }) => (
            <Button key={value} variant="secondary" aria-pressed={workout === value} onClick={() => setWorkout(value)} className="aria-pressed:border-primary">
              <Icon aria-hidden strokeWidth={1.5} />
              {label}
            </Button>
          ))}
        </div>
      </Row>

      <Row name="Read for 30 minutes" kind="Time spent" value={reading} target={30} summary={`${reading} min, ${Math.round(((reading ?? 0) / 30) * 100)}%`} onClear={() => setReading(null)}>
        <label htmlFor={`${id}-reading`} className="sr-only">
          Minutes read
        </label>
        <input
          id={`${id}-reading`}
          type="range"
          min={0}
          max={45}
          step={5}
          value={reading ?? 0}
          onChange={(event) => setReading(Number(event.target.value))}
          aria-valuetext={reading === null ? "Not recorded" : `${reading} minutes`}
          className="h-11 w-full cursor-pointer accent-primary"
        />
      </Row>

      <Row name="Solve 5 problems" kind="A count" value={problems} target={5} summary={`${problems} of 5, ${Math.round(((problems ?? 0) / 5) * 100)}%`} onClear={() => setProblems(null)}>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="icon" aria-label="One fewer problem" disabled={problems === 0} onClick={() => setProblems(problems === null ? 0 : problems - 1)}>
            <Minus aria-hidden strokeWidth={1.5} />
          </Button>
          <span className="type-metric w-14 text-center">{problems ?? <span className="sr-only">Not recorded</span>}</span>
          <Button variant="secondary" size="icon" aria-label="One more problem" disabled={problems === 9} onClick={() => setProblems((problems ?? 0) + 1)}>
            <Plus aria-hidden strokeWidth={1.5} />
          </Button>
        </div>
      </Row>
    </ul>
  );
}
