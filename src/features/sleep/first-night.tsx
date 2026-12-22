import { Panel } from "@/components/shared/panel";

import { DEFAULT_SLEEP_TARGET_MINUTES, formatDuration, toAxisSpan } from "./night";
import { NightAxis } from "./night-axis";
import { NightPreview } from "./night-preview";

const EXAMPLE_BEDTIME = 23 * 60;

/** What someone with no recorded sleep sees first. */
export function FirstNight() {
  return (
    <Panel aria-labelledby="first-night-title">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-lg">
          <h2 id="first-night-title" className="text-xl font-medium">
            Your first night goes here
          </h2>
          <p className="type-body mt-1 text-pretty text-muted-foreground">
            A night is two times: when you fell asleep and when you woke up. You can&apos;t save one until accounts are
            ready, but you can try it now.
          </p>
        </div>
        <NightPreview />
      </div>
      <NightAxis
        variant="empty"
        span={toAxisSpan(EXAMPLE_BEDTIME, DEFAULT_SLEEP_TARGET_MINUTES)}
        caption={`${formatDuration(DEFAULT_SLEEP_TARGET_MINUTES)} target`}
      />
    </Panel>
  );
}
