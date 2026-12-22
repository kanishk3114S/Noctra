import { cn } from "@/lib/utils";

import { HEAT_CELL } from "./heat-cell";
import type { HeatLevel } from "./heat-level";

/** Progress against a daily target, PRD 6.5. Shared by sleep and goals. */
const HEAT_SCALE: { level: HeatLevel; label: string }[] = [
  { level: 5, label: "110% or more" },
  { level: 4, label: "90 to 109%" },
  { level: 3, label: "75 to 89%" },
  { level: 2, label: "50 to 74%" },
  { level: 1, label: "Below 50%" },
  { level: 0, label: "Not recorded" },
];

export function HeatScale({ title }: { title: string }) {
  return (
    <div>
      <h3 className="type-label font-semibold">{title}</h3>
      <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-3 wide:grid-cols-1">
        {HEAT_SCALE.map(({ level, label }) => (
          <li key={level} className="type-label flex items-center gap-2 text-muted-foreground">
            <span aria-hidden className={cn("size-3 shrink-0 rounded-sm", HEAT_CELL[level])} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
