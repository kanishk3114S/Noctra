import { Panel } from "@/components/shared/panel";

import { formatDuration, toAxisSpan } from "./night";
import { NightAxis } from "./night-axis";
import { SleepDialog } from "./sleep-dialog";

const EXAMPLE_BEDTIME = 23 * 60;

/** What someone with no recorded sleep sees first. */
export function FirstNight({ target, timezone }: { target: number; timezone: string | null }) {
  return (
    <Panel aria-labelledby="first-night-title">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-lg">
          <h2 id="first-night-title" className="type-title">
            Your first night goes here
          </h2>
          <p className="type-body mt-1 text-pretty text-muted-foreground">
            A night is two times: when you fell asleep and when you woke up. Log last night to light your first tile.
          </p>
        </div>
        <SleepDialog label="Log last night" variant="secondary" timezone={timezone} />
      </div>
      <NightAxis variant="empty" span={toAxisSpan(EXAMPLE_BEDTIME, target)} caption={`${formatDuration(target)} target`} />
    </Panel>
  );
}
