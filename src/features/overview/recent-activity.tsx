import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import type { Goal, GoalEntry, SleepSession } from "@/db/types";
import { formatAmount } from "@/features/goals/goal";
import { minutesAsleep } from "@/features/sleep/days";
import { formatDuration } from "@/features/sleep/night";
import { formatIsoDate } from "@/lib/dates/local-date";

type Activity = { id: string; date: string; label: string; amount: string; href: string };

type RecentActivityProps = {
  sessions: readonly SleepSession[];
  entries: readonly GoalEntry[];
  goals: readonly Goal[];
  limit: number;
};

/** The latest sleep and goal days together, PRD 5.6. Each opens where it can be seen in full. */
export function RecentActivity({ sessions, entries, goals, limit }: RecentActivityProps) {
  const sleep = sessions.map(
    (session): Activity => ({ id: session.id, date: session.sleep_date, label: session.session_type === "nap" ? "Nap" : "Sleep", amount: formatDuration(minutesAsleep(session)), href: "/sleep" }),
  );
  const progress = entries.flatMap((entry): Activity[] => {
    const goal = goals.find(({ id }) => id === entry.goal_id);
    return goal ? [{ id: entry.id, date: entry.entry_date, label: goal.name, amount: formatAmount(goal, entry.value), href: `/goals/${goal.id}` }] : [];
  });
  const latest = [...sleep, ...progress].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);

  if (latest.length === 0) {
    return (
      <Panel>
        <EmptyState title="Recent activity" description="Your latest sleep and goal progress show up here as you record them." />
      </Panel>
    );
  }
  return (
    <Panel aria-labelledby="recent-title">
      <PanelHeader>
        <PanelTitle id="recent-title">Recent activity</PanelTitle>
      </PanelHeader>
      <ul>
        {latest.map(({ id, date, label, amount, href }) => (
          <li key={id} className="type-body grid grid-cols-[6.5rem_minmax(0,1fr)_auto] gap-4 border-t py-2.5">
            <span className="text-muted-foreground">{formatIsoDate(date, { weekday: "short", month: "short", day: "numeric" })}</span>
            <Link href={href} prefetch className="truncate underline decoration-transparent underline-offset-4 hover:decoration-foreground">
              {label}
            </Link>
            <span className="tabular-nums">{amount}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
