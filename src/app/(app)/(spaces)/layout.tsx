import { Suspense } from "react";

import { loadGoalList } from "@/features/goals/load-goal-list";
import { SpaceSwitcher } from "@/features/goals/space-switcher";
import { attempt } from "@/lib/attempt";

/** Sleep and every goal are spaces of the same shape. The switcher stays in place while the space under it changes. */
export default function SpacesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="mb-6 h-12 border-b" />}>
        <Switcher />
      </Suspense>
      {children}
    </>
  );
}

async function Switcher() {
  const loaded = await attempt(loadGoalList);
  // Without the goals, the way back to sleep and to the list still works.
  return <SpaceSwitcher goals={loaded?.active ?? []} />;
}
