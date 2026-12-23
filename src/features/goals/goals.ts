import "server-only";

import type { Goal, GoalEntry } from "@/db/types";
import { getOrCreateProfile } from "@/features/profile/profile";
import { requireUser } from "@/lib/auth/session";
import { getDataApi } from "@/lib/data-api/client";
import { readAll } from "@/lib/data-api/read-all";
import type { ChangeOutcome } from "@/lib/http/respond";

import { amountProblem, type GoalDay, MAX_GOALS } from "./goal";
import type { ValidEntryInput, ValidGoalInput } from "./schema";

/** Stands in for "no end". */
const LAST_DATE = "9999-12-31";
/** The earliest place on Earth is 14 hours ahead of UTC. */
const MOST_AHEAD_MS = 14 * 60 * 60 * 1000;

const GONE: ChangeOutcome = { ok: false, status: 404, message: "This goal no longer exists. Reload the page to see the latest." };

/** Row Level Security limits every query here to the signed-in user's rows. */
async function goals() {
  await requireUser();
  return getDataApi().from("goals");
}

async function goalEntries() {
  await requireUser();
  return getDataApi().from("goal_entries");
}

/** Every goal, oldest first, archived ones included. */
export async function listGoals(): Promise<Goal[]> {
  const table = await goals();
  const { data, error } = await table.select("*").order("sort_order").order("created_at");
  if (error) throw new Error(`Could not load goals (${error.code})`);
  return data;
}

export async function getGoal(id: string): Promise<Goal | null> {
  const table = await goals();
  const { data, error } = await table.select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load a goal (${error.code})`);
  return data;
}

type DayOfGoal = GoalDay & Pick<GoalEntry, "goal_id">;

/** Recorded days, oldest first: of one goal for good, or of every goal between two dates. */
export async function listGoalDays(filter: { goalId: string } | { from: string; to?: string }): Promise<DayOfGoal[]> {
  return readAll("goal progress", async (first, last) => {
    const table = await goalEntries();
    const query = table.select("goal_id, entry_date, value", { count: "exact" });
    const chosen = "goalId" in filter ? query.eq("goal_id", filter.goalId) : query.gte("entry_date", filter.from).lte("entry_date", filter.to ?? LAST_DATE);
    return chosen.order("entry_date").order("id").range(first, last);
  });
}

/** Every recorded day with its note, oldest first, for the download. */
export async function listAllEntries(): Promise<GoalEntry[]> {
  return readAll("goal progress for the download", async (first, last) => {
    const table = await goalEntries();
    return table.select("*", { count: "exact" }).order("entry_date").order("id").range(first, last);
  });
}

/** The latest recorded days, newest first. */
export async function listRecentEntries(limit: number, goalId?: string): Promise<GoalEntry[]> {
  const table = await goalEntries();
  const query = table.select("*");
  const { data, error } = await (goalId ? query.eq("goal_id", goalId) : query).order("entry_date", { ascending: false }).order("updated_at", { ascending: false }).limit(limit);
  if (error) throw new Error(`Could not load goal activity (${error.code})`);
  return data;
}

export async function getEntry(goalId: string, date: string): Promise<GoalEntry | null> {
  const table = await goalEntries();
  const { data, error } = await table.select("*").eq("goal_id", goalId).eq("entry_date", date).maybeSingle();
  if (error) throw new Error(`Could not load a day of a goal (${error.code})`);
  return data;
}

function toRow({ name, description, icon, color, trackingType, target, unit }: ValidGoalInput) {
  return {
    name,
    description,
    icon,
    color,
    tracking_type: trackingType,
    target_value: trackingType === "boolean" ? null : target,
    unit: trackingType === "count" ? unit : null,
  };
}

export async function createGoal(input: ValidGoalInput): Promise<ChangeOutcome> {
  // Goals reference the profile, which may not exist before the first save.
  await getOrCreateProfile();
  if ((await listGoals()).length >= MAX_GOALS) {
    return { ok: false, status: 409, message: `You have ${MAX_GOALS} goals, which is the most NOCTRA keeps. Delete one you no longer need first.` };
  }
  const table = await goals();
  const { data, error } = await table.insert(toRow(input)).select("id").single();
  if (error) throw new Error(`Could not save the goal (${error.code})`);
  return { ok: true, id: data.id };
}

/** The tracking type is fixed: changing it would give every recorded day another meaning. */
export async function updateGoal(id: string, input: ValidGoalInput): Promise<ChangeOutcome> {
  const table = await goals();
  const { data, error } = await table.update(toRow(input)).eq("id", id).eq("tracking_type", input.trackingType).select("id");
  if (error) throw new Error(`Could not save the goal (${error.code})`);
  return data.length === 0 ? GONE : { ok: true };
}

/** Keeps every recorded day. */
export async function setArchived(id: string, archived: boolean): Promise<ChangeOutcome> {
  const table = await goals();
  const { data, error } = await table
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error) throw new Error(`Could not archive the goal (${error.code})`);
  return data.length === 0 ? GONE : { ok: true };
}

/** The database deletes the goal's recorded days with it. */
export async function deleteGoal(id: string): Promise<ChangeOutcome> {
  const table = await goals();
  const { data, error } = await table.delete().eq("id", id).select("id");
  if (error) throw new Error(`Could not delete the goal (${error.code})`);
  return data.length === 0 ? GONE : { ok: true };
}

/** Records a day, or replaces what was there, so sending it twice changes nothing. */
export async function saveEntry(goalId: string, date: string, { value, note }: ValidEntryInput): Promise<ChangeOutcome> {
  // The server doesn't know the local date, only that it can't be later than this one.
  if (date > new Date(Date.now() + MOST_AHEAD_MS).toISOString().slice(0, 10)) {
    return { ok: false, status: 400, message: "That day hasn't happened yet." };
  }
  // Also the ownership check: someone else's goal is not there to be found.
  const goal = await getGoal(goalId);
  if (!goal) return GONE;
  const problem = amountProblem(goal.tracking_type, value);
  if (problem) return { ok: false, status: 400, message: problem, field: "value" };
  const table = await goalEntries();
  const { error } = await table.upsert({ goal_id: goalId, entry_date: date, value, ...(note === undefined ? {} : { note }) }, { onConflict: "goal_id,entry_date" });
  if (error) throw new Error(`Could not save progress (${error.code})`);
  return { ok: true };
}

/** Back to not recorded. Clearing an empty day is fine: the day ends up empty either way. */
export async function deleteEntry(goalId: string, date: string): Promise<ChangeOutcome> {
  const table = await goalEntries();
  const { error } = await table.delete().eq("goal_id", goalId).eq("entry_date", date);
  if (error) throw new Error(`Could not clear the day (${error.code})`);
  return { ok: true };
}
