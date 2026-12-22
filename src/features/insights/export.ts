import type { Goal, GoalEntry } from "@/db/types";
import { targetOf } from "@/features/goals/goal";
import { minutesAsleep } from "@/features/sleep/days";
import { localTimes } from "@/features/sleep/describe-session";
import { QUALITY_LABELS } from "@/features/sleep/quality";
import type { RecordedSleep } from "@/features/sleep/sessions";
import { toCsv } from "@/lib/csv";
import { toTimeValue } from "@/lib/dates/minutes";
import type { LocalTime } from "@/lib/dates/time-zone";

const at = ({ date, minutes }: LocalTime) => `${date} ${toTimeValue(minutes)}`;

export function sleepCsv(sessions: readonly RecordedSleep[]): string {
  return toCsv(
    ["Date", "Kind", "Fell asleep", "Woke up", "Timezone", "Minutes asleep", "How it felt", "Note"],
    sessions.map((session) => {
      const { start, end } = localTimes(session);
      const kind = session.session_type === "nap" ? "Nap" : "Night";
      return [session.sleep_date, kind, at(start), at(end), session.timezone, minutesAsleep(session), session.quality ? QUALITY_LABELS[session.quality - 1] : null, session.note];
    }),
  );
}

const MEASURES: Record<Goal["tracking_type"], (goal: Goal) => string> = {
  boolean: () => "done (1) or not (0)",
  duration: () => "minutes",
  count: ({ unit }) => unit ?? "count",
};

export function goalsCsv(goals: readonly Goal[], entries: readonly GoalEntry[]): string {
  const byId = new Map(goals.map((goal) => [goal.id, goal]));
  return toCsv(
    ["Date", "Goal", "Amount", "Target", "Measured in", "Target met", "Note"],
    entries.flatMap((entry) => {
      const goal = byId.get(entry.goal_id);
      if (!goal) return [];
      const target = targetOf(goal);
      return [[entry.entry_date, goal.name, entry.value, target, MEASURES[goal.tracking_type](goal), entry.value >= target ? "Yes" : "No", entry.note]];
    }),
  );
}
