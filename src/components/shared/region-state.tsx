import { cn } from "@/lib/utils";

import { EmptyState } from "./empty-state";
import { Panel } from "./panel";

/** Holds a region's space while its data loads. */
export function RegionLoading({ label, className }: { label: string; className?: string }) {
  return (
    <div role="status" className={cn("border bg-surface", className)}>
      <span className="sr-only">Loading {label}</span>
    </div>
  );
}

/** Says a region failed, without taking the page down with it. */
export function RegionError({ title }: { title: string }) {
  return (
    <Panel role="alert">
      <EmptyState title={title} description="Nothing you recorded is lost. Reload the page to try again." />
    </Panel>
  );
}
