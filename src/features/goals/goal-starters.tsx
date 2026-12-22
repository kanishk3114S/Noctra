import { EmptyState } from "@/components/shared/empty-state";

import { GoalDialog } from "./goal-dialog";
import type { GoalInput } from "./schema";

const STARTERS: { label: string; start: Partial<GoalInput> }[] = [
  { label: "Read 30 minutes", start: { name: "Read", icon: "book", color: "sea", trackingType: "duration", target: 30 } },
  { label: "Work out", start: { name: "Work out", icon: "workout", color: "rose", trackingType: "boolean" } },
  { label: "Solve 5 problems", start: { name: "Solve problems", icon: "code", color: "iris", trackingType: "count", target: 5, unit: "problems" } },
];

/** What someone without goals sees. Each starter opens the form filled in, and nothing is saved until they save it. */
export function GoalStarters() {
  return (
    <EmptyState title="No goals yet" description="Pick something you want to do most days. Each goal gets a year of its own to fill. Start from one of these, or make your own.">
      <div className="flex flex-wrap gap-2">
        {STARTERS.map(({ label, start }) => (
          <GoalDialog key={label} label={label} variant="secondary" start={start} />
        ))}
      </div>
    </EmptyState>
  );
}
