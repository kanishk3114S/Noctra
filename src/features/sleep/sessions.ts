import "server-only";

import type { SleepSession } from "@/db/types";
import type { SleepRecord } from "@/features/insights/sleep-insights";
import { getOrCreateProfile } from "@/features/profile/profile";
import { requireUser } from "@/lib/auth/session";
import { getDataApi } from "@/lib/data-api/client";
import { readAll } from "@/lib/data-api/read-all";
import type { ChangeOutcome } from "@/lib/http/respond";

import { minutesAsleep, type SleepDay, totalByDay } from "./days";
import { describeSession, localTimes } from "./describe-session";
import { resolveSession } from "./resolve-session";
import type { ValidSleepInput } from "./schema";

const OVERLAP = "23P01";
const CHECK_VIOLATION = "23514";
/** Stands in for "no end". */
const LAST_DATE = "9999-12-31";

const GONE: ChangeOutcome = { ok: false, status: 404, message: "This sleep was already deleted. Reload the page to see the latest." };

/** Row Level Security limits every query here to the signed-in user's rows. */
async function sleepSessions() {
  await requireUser();
  return getDataApi().from("sleep_sessions");
}

/** One page of history, newest first. `before` is the end of the last sleep already shown. */
export async function listSessions({ before, limit }: { before?: string; limit: number }): Promise<{ sessions: SleepSession[]; hasMore: boolean }> {
  const table = await sleepSessions();
  let query = table.select("*").order("end_at", { ascending: false });
  if (before) query = query.lt("end_at", before);
  // One extra row says whether there is another page.
  const { data, error } = await query.limit(limit + 1);
  if (error) throw new Error(`Could not load sleep history (${error.code})`);
  return { sessions: data.slice(0, limit), hasMore: data.length > limit };
}

/** Every sleep that counts toward one date, earliest first. */
export async function listSessionsOn(date: string): Promise<SleepSession[]> {
  const table = await sleepSessions();
  const { data, error } = await table.select("*").eq("sleep_date", date).order("end_at");
  if (error) throw new Error(`Could not load the sleep of a day (${error.code})`);
  return data;
}

/** Total sleep for every recorded date from `from` on, or up to and including `to`. */
export async function listSleepDays(from: string, to = LAST_DATE): Promise<SleepDay[]> {
  const rows = await readAll("sleep totals", async (first, last) => {
    const table = await sleepSessions();
    return table.select("sleep_date, start_at, end_at", { count: "exact" }).gte("sleep_date", from).lte("sleep_date", to).order("end_at").range(first, last);
  });
  return totalByDay(rows);
}

/** Every night and nap with its clock times, for Insights. */
export async function listSleepRecords(from: string, to = LAST_DATE): Promise<SleepRecord[]> {
  const rows = await readAll("sleep times", async (first, last) => {
    const table = await sleepSessions();
    return table
      .select("sleep_date, start_at, end_at, timezone, session_type", { count: "exact" })
      .gte("sleep_date", from)
      .lte("sleep_date", to)
      .order("end_at")
      .range(first, last);
  });
  return rows.map((row) => {
    const { start, end } = localTimes(row);
    return { date: row.sleep_date, minutes: minutesAsleep(row), bedtime: start.minutes, waking: end.minutes, isNight: row.session_type === "main" };
  });
}

/** Everything ever recorded, oldest first, for the download. */
export async function listAllSessions(): Promise<RecordedSleep[]> {
  return readAll("sleep for the download", async (first, last) => {
    const table = await sleepSessions();
    return table.select("sleep_date, start_at, end_at, timezone, session_type, quality, note", { count: "exact" }).order("end_at").range(first, last);
  });
}

/** What someone enters about one sleep, without the database's own columns. */
export type RecordedSleep = Pick<SleepSession, "sleep_date" | "start_at" | "end_at" | "timezone" | "session_type" | "quality" | "note">;

function toRow(input: ValidSleepInput): { ok: true; row: RecordedSleep } | Extract<ChangeOutcome, { ok: false }> {
  const times = resolveSession(input, new Date());
  if (!times.ok) return { ok: false, status: 400, message: times.message, field: times.field };
  return {
    ok: true,
    row: {
      sleep_date: input.sleepDate,
      start_at: times.startAt.toISOString(),
      end_at: times.endAt.toISOString(),
      timezone: input.timezone,
      session_type: input.type,
      quality: input.quality,
      note: input.note,
    },
  };
}

/** Names the entry that is in the way, so the person knows which one to fix. */
async function describeOverlap(row: RecordedSleep, ownId?: string): Promise<ChangeOutcome> {
  const table = await sleepSessions();
  let query = table.select("*").lt("start_at", row.end_at).gt("end_at", row.start_at);
  if (ownId) query = query.neq("id", ownId);
  const { data } = await query.order("start_at").limit(1);
  const other = data?.[0];
  const which = other ? `the ${describeSession(other)}` : "sleep you already recorded";
  return { ok: false, status: 409, message: `This overlaps ${which}. Change these times, or edit that entry first.` };
}

async function toFailure(error: { code: string }, row: RecordedSleep, ownId?: string): Promise<ChangeOutcome> {
  if (error.code === OVERLAP) return describeOverlap(row, ownId);
  if (error.code === CHECK_VIOLATION) return { ok: false, status: 400, message: "The database didn't accept these times. Check the date, both times and the timezone." };
  throw new Error(`Could not save sleep (${error.code})`);
}

export async function createSession(input: ValidSleepInput): Promise<ChangeOutcome> {
  const parsed = toRow(input);
  if (!parsed.ok) return parsed;
  // Sleep rows reference the profile, which may not exist before the first save.
  await getOrCreateProfile();
  const table = await sleepSessions();
  const { error } = await table.insert(parsed.row);
  if (error) return toFailure(error, parsed.row);
  return { ok: true };
}

export async function updateSession(id: string, input: ValidSleepInput): Promise<ChangeOutcome> {
  const parsed = toRow(input);
  if (!parsed.ok) return parsed;
  const table = await sleepSessions();
  const { data, error } = await table.update(parsed.row).eq("id", id).select("id");
  if (error) return toFailure(error, parsed.row, id);
  return data.length === 0 ? GONE : { ok: true };
}

export async function deleteSession(id: string): Promise<ChangeOutcome> {
  const table = await sleepSessions();
  const { data, error } = await table.delete().eq("id", id).select("id");
  if (error) throw new Error(`Could not delete sleep (${error.code})`);
  return data.length === 0 ? GONE : { ok: true };
}
