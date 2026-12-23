/** REAL Neon: public profiles, pictures and comments through the live Data API, with throwaway users. */
import type { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { GET as GET_AVATAR } from "@/app/api/avatars/[id]/route";
import { DELETE as DELETE_COMMENT } from "@/app/api/comments/[id]/route";
import { POST as POST_COMMENT } from "@/app/api/people/[username]/comments/route";
import { PATCH as SAVE_ABOUT } from "@/app/api/profile/about/route";
import { PUT as PUT_AVATAR } from "@/app/api/profile/avatar/route";
import { PUT as MARK_SEEN } from "@/app/api/profile/comments-seen/route";
import { explorePeople, getPerson, listComments, listNewComments, listPersonDays, listPersonGoals, listPersonSessions } from "@/features/community/people";
import { getAvatarId, getOrCreateProfile } from "@/features/profile/profile";

import { data, removeUsers, signUp, type User } from "./users";

const current = vi.hoisted(() => ({ user: null as { id: string; email: string; jwt: string } | null }));

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => current.user && { value: current.user.id } }) }));
vi.mock("@/lib/auth/server", () => ({
  isAuthConfigured: () => true,
  getAuth: () => ({ token: async () => ({ data: { token: current.user?.jwt } }) }),
}));
vi.mock("@/lib/auth/session", () => {
  const user = () => current.user && { ...current.user, name: "Test" };
  return { getSessionUser: async () => user(), requireUser: async () => user() };
});

const headers = { host: "localhost:3000", origin: "http://localhost:3000" };
const request = (method: string, body: BodyInit) => new Request("http://localhost:3000/api", { method, headers, body });
const json = (method: string, body: unknown) => request(method, JSON.stringify(body));
const username = `t_${Date.now().toString(36)}`;
const about = { name: "Alice", username, bio: "Night owl", isPublic: true, sharesNotes: false, sharesGoals: false, allowsComments: true };
const to = { params: Promise.resolve({ username }) };
const say = async (sessionId: string | null = null, body = "Try earplugs") => (await POST_COMMENT(json("POST", { body, sessionId }), to)).status;

let alice: User;
let bob: User;

beforeAll(async () => {
  [alice, bob] = await Promise.all([signUp("community-a"), signUp("community-b")]);
  for (const user of [alice, bob]) {
    current.user = user;
    await getOrCreateProfile();
  }
  const night = { sleep_date: "2026-03-10", start_at: "2026-03-09T23:00Z", end_at: "2026-03-10T07:00Z", timezone: "UTC", session_type: "main", note: "Noisy street" };
  expect((await data("sleep_sessions", alice.jwt, "POST", night)).status).toBe(201);
});
afterAll(() => removeUsers([alice, bob]));
beforeEach(() => {
  current.user = bob;
});

it("shows a profile only once its owner makes it public, and notes only when shared", async () => {
  expect(await getPerson(username)).toBeNull();
  expect(await say()).toBe(404);

  current.user = alice;
  expect((await SAVE_ABOUT(json("PATCH", about))).status).toBe(204);
  current.user = bob;
  expect((await SAVE_ABOUT(json("PATCH", { ...about, name: "Bob" }))).status).toBe(409);

  expect(await getPerson(username)).toMatchObject({ display_name: "Alice", bio: "Night owl", is_you: false, shares_notes: false });
  expect((await explorePeople(username, 1)).people).toMatchObject([{ username, days: [{ date: "2026-03-10", minutes: 480 }] }]);
  expect(await listPersonDays(username, "2026-01-01", "2026-12-31")).toEqual([{ date: "2026-03-10", minutes: 480 }]);
  expect(await listPersonSessions(username, "2027-01-01", 5)).toMatchObject([{ starts: "2026-03-09T23:00", note: null }]);
  expect(await listPersonGoals(username)).toEqual([]);
  // The tables themselves stay shut.
  for (const table of ["profiles", "sleep_sessions", "comments"]) {
    const rows: unknown = await (await data(`${table}?${table === "profiles" ? "id" : table === "comments" ? "profile_id" : "user_id"}=eq.${alice.id}`, bob.jwt)).json();
    expect(rows, table).toEqual([]);
  }
  expect((await data("rpc/person", null, "POST", { handle: username })).ok).toBe(false);
  expect((await data("rpc/visible_profile", bob.jwt, "POST", { handle: username })).ok).toBe(false);

  current.user = alice;
  expect((await SAVE_ABOUT(json("PATCH", { ...about, sharesNotes: true }))).status).toBe(204);
  current.user = bob;
  expect(await listPersonSessions(username, "2027-01-01", 5)).toMatchObject([{ note: "Noisy street" }]);
});

it("takes a comment, tells the owner, and lets them remove it", async () => {
  const [night] = await listPersonSessions(username, "2027-01-01", 5);
  expect(await say(night.id)).toBe(204);
  expect(await say(null, "  ")).toBe(400);
  const { comments, hasMore } = await listComments(username, night.id, null);
  expect(comments).toMatchObject([{ body: "Try earplugs", author_username: null, can_delete: true }]);
  expect(hasMore).toBe(false);
  expect((await listComments(username, night.id, comments[0].created_at)).comments).toEqual([]);

  current.user = alice;
  const [news] = await listNewComments();
  expect(news).toMatchObject({ body: "Try earplugs", sleep_date: "2026-03-10" });
  expect((await MARK_SEEN(json("PUT", { until: news.created_at }))).status).toBe(204);
  expect(await listNewComments()).toEqual([]);
  const remove = () => DELETE_COMMENT(json("DELETE", {}), { params: Promise.resolve({ id: news.id }) });
  expect((await remove()).status).toBe(204);
  expect((await remove()).status).toBe(404);
});

it("keeps one picture, at a new address each time, and refuses anything but a small JPEG", async () => {
  current.user = alice;
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
  expect((await PUT_AVATAR(request("PUT", jpeg))).status).toBe(204);
  const first = await getAvatarId();
  expect((await PUT_AVATAR(request("PUT", jpeg))).status).toBe(204);
  const second = await getAvatarId();
  expect(second).not.toBe(first);
  expect((await PUT_AVATAR(request("PUT", "<svg/>"))).status).toBe(400);
  expect((await PUT_AVATAR(request("PUT", new Uint8Array(90_001).fill(0xff)))).status).toBe(400);

  current.user = bob;
  const read = (id: string | null) => GET_AVATAR(new Request("http://localhost:3000") as NextRequest, { params: Promise.resolve({ id: id ?? "" }) });
  const response = await read(second);
  expect(response.headers.get("content-type")).toBe("image/jpeg");
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(jpeg);
  expect((await read(first)).status).toBe(404);
});
