import "server-only";

import type { BlockedPerson, HiddenPerson, Report } from "@/db/types";
import { getOrCreateProfile } from "@/features/profile/profile";
import { requireUser } from "@/lib/auth/session";
import { getDataApi } from "@/lib/data-api/client";
import type { ChangeOutcome } from "@/lib/http/respond";

import type { ReportDecision, SafetyTarget, ValidReport } from "./safety";

/**
 * Blocking, reporting and reviewing, through the functions in
 * drizzle/0006_block_report.sql. They check who is a moderator themselves:
 * anyone else gets nothing back, and changes nothing.
 */
async function read<T>(what: string, answer: PromiseLike<{ data: T; error: { code: string } | null }>): Promise<T> {
  const { data, error } = await answer;
  if (error) throw new Error(`Could not ${what} (${error.code})`);
  return data;
}

const GONE: ChangeOutcome = { ok: false, status: 404, message: "This isn't here any more. Reload the page to see the latest." };

export async function blockPerson({ username, commentId }: SafetyTarget): Promise<ChangeOutcome> {
  // A block refers to the profile of whoever makes it, which may not exist before the first save.
  await getOrCreateProfile();
  const outcome = await read("block this person", getDataApi().rpc("block_person", { handle: username, about_comment: commentId }));
  return outcome === "ok" ? { ok: true } : GONE;
}

/** Row Level Security lets only whoever made the block do this. */
export async function unblockPerson(id: string): Promise<ChangeOutcome> {
  await requireUser();
  const removed = await read("unblock this person", getDataApi().from("blocks").delete().eq("id", id).select("id"));
  return removed?.length ? { ok: true } : GONE;
}

export async function listBlocked(): Promise<BlockedPerson[]> {
  await requireUser();
  return (await read("load blocked people", getDataApi().rpc("my_blocks"))) ?? [];
}

export async function reportPerson({ username, commentId, reason, details }: ValidReport): Promise<ChangeOutcome> {
  await getOrCreateProfile();
  const outcome = await read("send the report", getDataApi().rpc("report_person", { handle: username, about_comment: commentId, report_reason: reason, report_details: details }));
  if (outcome === "ok") return { ok: true };
  return outcome === "slow" ? { ok: false, status: 429, message: "That's a lot of reports in a day. Try again tomorrow." } : GONE;
}

/** Null for everyone who isn't a moderator. */
export async function countOpenReports(): Promise<number | null> {
  await requireUser();
  return read("count the reports", getDataApi().rpc("open_report_count"));
}

export type ReviewDesk = { reports: Report[]; hidden: HiddenPerson[] };

/** Null for everyone who isn't a moderator. */
export async function loadReviewDesk(): Promise<ReviewDesk | null> {
  const [count, reports, hidden] = await Promise.all([
    countOpenReports(),
    read("load the reports", getDataApi().rpc("open_reports")),
    read("load hidden profiles", getDataApi().rpc("hidden_people")),
  ]);
  return count === null ? null : { reports: reports ?? [], hidden: hidden ?? [] };
}

export async function reviewReport(id: string, decision: ReportDecision): Promise<ChangeOutcome> {
  await requireUser();
  const outcome = await read("review the report", getDataApi().rpc("review_report", { report: id, decision }));
  return outcome === "ok" ? { ok: true } : GONE;
}

export async function showProfileAgain(id: string): Promise<ChangeOutcome> {
  await requireUser();
  const outcome = await read("show the profile again", getDataApi().rpc("show_again", { person_id: id }));
  return outcome === "ok" ? { ok: true } : GONE;
}
