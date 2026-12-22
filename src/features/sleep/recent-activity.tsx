import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import type { SleepSession } from "@/db/types";
import { formatIsoDate } from "@/lib/dates/local-date";

import { minutesAsleep } from "./days";
import { formatDuration } from "./night";

export function RecentActivity({ sessions }: { sessions: readonly SleepSession[] }) {
  if (sessions.length === 0) {
    return (
      <Panel>
        <EmptyState title="Recent activity" description="Your latest nights and naps show up here as you record them." />
      </Panel>
    );
  }
  return (
    <Panel aria-labelledby="recent-title">
      <PanelHeader>
        <PanelTitle id="recent-title">Recent activity</PanelTitle>
        <Link href="/sleep" className="type-label underline decoration-input underline-offset-4 hover:decoration-foreground">
          All sleep
        </Link>
      </PanelHeader>
      <ul>
        {sessions.map((session) => (
          <li key={session.id} className="type-body flex justify-between gap-4 border-t py-2.5">
            <span className="text-muted-foreground">
              {formatIsoDate(session.sleep_date, { weekday: "short", month: "short", day: "numeric" })}
              {session.session_type === "nap" ? ", nap" : null}
            </span>
            <span className="tabular-nums">{formatDuration(minutesAsleep(session))}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
