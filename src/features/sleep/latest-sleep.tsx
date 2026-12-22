import { Panel } from "@/components/shared/panel";
import type { SleepSession } from "@/db/types";
import { formatIsoDate } from "@/lib/dates/local-date";

import { minutesAsleep } from "./days";
import { localTimes } from "./describe-session";
import { describeAgainstTarget, formatDuration, toAxisSpan } from "./night";
import { NightAxis } from "./night-axis";
import { QUALITY_LABELS } from "./quality";
import { SleepDialog } from "./sleep-dialog";

/** The last recorded sleep against the target, PRD 5.3. */
export function LatestSleep({ session, target }: { session: SleepSession; target: number }) {
  const minutes = minutesAsleep(session);
  const { start, clock } = localTimes(session);
  const span = toAxisSpan(start.minutes, minutes);
  return (
    <Panel aria-labelledby="latest-sleep-title">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="latest-sleep-title" className="type-heading">
            {session.session_type === "nap" ? "Latest nap" : "Latest night"}
          </h2>
          <p className="type-body text-muted-foreground">
            <time dateTime={session.sleep_date}>{formatIsoDate(session.sleep_date, { weekday: "long", month: "long", day: "numeric" })}</time>, {clock}
          </p>
        </div>
        <SleepDialog session={session} label="Edit" variant="secondary" />
      </div>
      <p className="type-metric">{formatDuration(minutes)}</p>
      <p className="type-body mt-1 mb-5 text-muted-foreground">
        {describeAgainstTarget(minutes, target)}
        {session.quality ? `. Felt ${QUALITY_LABELS[session.quality - 1].toLowerCase()}` : null}
      </p>
      {span ? <NightAxis variant="recorded" span={span} caption={formatDuration(minutes)} /> : null}
    </Panel>
  );
}
