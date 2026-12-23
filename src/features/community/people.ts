import "server-only";

import type { NewComment, Person, PersonComment, PersonGoal, PersonSession, PersonSummary } from "@/db/types";
import { getOrCreateProfile } from "@/features/profile/profile";
import type { SleepDay } from "@/features/sleep/days";
import { requireUser } from "@/lib/auth/session";
import { getDataApi } from "@/lib/data-api/client";
import { addDays } from "@/lib/dates/local-date";
import type { ChangeOutcome } from "@/lib/http/respond";

import type { ValidComment } from "./comment";

/**
 * Everything here goes through the functions in drizzle/0004_community.sql and 0006_block_report.sql. They
 * decide what a profile shows, and answer with nothing for a private one. Never
 * read another person's rows from the tables: their policies refuse it.
 */
type Answer<T> = PromiseLike<{ data: T | null; error: { code: string } | null }>;

async function read<T>(what: string, answer: Answer<T>): Promise<T> {
  const { data, error } = await answer;
  if (error || data === null) throw new Error(`Could not load ${what} (${error?.code})`);
  return data;
}

/** Explore answers with one more than this when there is another page. */
export const PEOPLE_PER_PAGE = 24;
const COMMENTS_PER_PAGE = 20;

export async function explorePeople(searchFor: string, page: number): Promise<{ people: PersonSummary[]; hasMore: boolean }> {
  await requireUser();
  const people = await read("people", getDataApi().rpc("explore_people", { search_for: searchFor, skip_rows: (page - 1) * PEOPLE_PER_PAGE }));
  return { people: people.slice(0, PEOPLE_PER_PAGE), hasMore: people.length > PEOPLE_PER_PAGE };
}

/** Null when there is no such profile, or it is private. The two look the same on purpose. */
export async function getPerson(username: string): Promise<Person | null> {
  await requireUser();
  const people = await read("a profile", getDataApi().rpc("person", { handle: username }));
  return people.at(0) ?? null;
}

export async function listPersonDays(username: string, from: string, to: string): Promise<SleepDay[]> {
  await requireUser();
  return read("a person's sleep", getDataApi().rpc("person_sleep_days", { handle: username, from_date: from, to_date: to }));
}

/** Every sleep of the latest `days` recorded days before a date, newest day first. */
export async function listPersonSessions(username: string, before: string, days: number): Promise<PersonSession[]> {
  await requireUser();
  return read("a person's nights", getDataApi().rpc("person_sessions", { handle: username, before_date: before, day_count: days }));
}

export async function listPersonSessionsOn(username: string, date: string): Promise<PersonSession[]> {
  const sessions = await listPersonSessions(username, addDays(date, 1), 1);
  return sessions.filter(({ sleep_date }) => sleep_date === date);
}

export async function listPersonGoals(username: string): Promise<PersonGoal[]> {
  await requireUser();
  return read("a person's goals", getDataApi().rpc("person_goals", { handle: username }));
}

export type CommentPage = { comments: PersonComment[]; hasMore: boolean };

/** Newest first. `before` is the time of the oldest one already shown. */
export async function listComments(username: string, sessionId: string | null, before: string | null): Promise<CommentPage> {
  await requireUser();
  const comments = await read("comments", getDataApi().rpc("person_comments", { handle: username, about_session: sessionId, before_time: before }));
  return { comments: comments.slice(0, COMMENTS_PER_PAGE), hasMore: comments.length > COMMENTS_PER_PAGE };
}

const REFUSED = {
  gone: { ok: false, status: 404, message: "This isn't shared any more. Reload the page to see the latest." },
  closed: { ok: false, status: 409, message: "This profile doesn't take comments right now." },
  slow: { ok: false, status: 429, message: "That's a lot of comments in an hour. Take a break and try again later." },
  paused: { ok: false, status: 409, message: "Your profile was hidden after a report, so you can't comment on others right now." },
} satisfies Record<string, ChangeOutcome>;

export async function addComment(username: string, { body, sessionId }: ValidComment): Promise<ChangeOutcome> {
  // A comment refers to its writer's profile, which may not exist before the first save.
  await getOrCreateProfile();
  const outcome = await read("the result of a comment", getDataApi().rpc("add_comment", { handle: username, about_session: sessionId, comment_body: body }));
  return outcome === "ok" ? { ok: true } : REFUSED[outcome];
}

/** Row Level Security lets only its writer and the owner of the profile do this. */
export async function deleteComment(id: string): Promise<ChangeOutcome> {
  await requireUser();
  const { data, error } = await getDataApi().from("comments").delete().eq("id", id).select("id");
  if (error) throw new Error(`Could not delete the comment (${error.code})`);
  return data.length === 0 ? { ok: false, status: 404, message: "This comment is already gone." } : { ok: true };
}

/** What others wrote to the signed-in person since they last looked. */
export async function listNewComments(): Promise<NewComment[]> {
  await requireUser();
  return read("new comments", getDataApi().rpc("my_new_comments"));
}

export async function markCommentsSeen(until: string): Promise<ChangeOutcome> {
  const { id } = await getOrCreateProfile();
  const { error } = await getDataApi().from("profiles").update({ comments_seen_at: until }).eq("id", id);
  if (error) throw new Error(`Could not mark the comments as read (${error.code})`);
  return { ok: true };
}

/** A picture's bytes, for anyone signed in who was given its ID. */
export async function readAvatar(id: string): Promise<Uint8Array<ArrayBuffer> | null> {
  await requireUser();
  const { data, error } = await getDataApi().rpc("avatar_image", { avatar: id });
  if (error) throw new Error(`Could not load a picture (${error.code})`);
  return data ? new Uint8Array(Buffer.from(data, "base64")) : null;
}
