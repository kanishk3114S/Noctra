/** REAL Neon: blocking and reporting through the live Data API, with throwaway users. Reviewing needs a moderator, whom only the database owner can add, so tests/integration covers it. */
import { afterAll, beforeAll, expect, it, vi } from "vitest";

import { DELETE as UNBLOCK } from "@/app/api/blocks/[id]/route";
import { POST as BLOCK } from "@/app/api/blocks/route";
import { POST as POST_COMMENT } from "@/app/api/people/[username]/comments/route";
import { PATCH as SAVE_ABOUT } from "@/app/api/profile/about/route";
import { PATCH as REVIEW } from "@/app/api/reports/[id]/route";
import { POST as REPORT } from "@/app/api/reports/route";
import { listBlocked, loadReviewDesk } from "@/features/community/moderation";
import { explorePeople, getPerson, listComments } from "@/features/community/people";
import { getOrCreateProfile } from "@/features/profile/profile";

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
const json = (method: string, body: unknown) => new Request("http://localhost:3000/api", { method, headers, body: JSON.stringify(body) });
const username = `s_${Date.now().toString(36)}`;
const comments = async () => (await listComments(username, null, null)).comments;

let alice: User;
let bob: User;

beforeAll(async () => {
  [alice, bob] = await Promise.all([signUp("safety-a"), signUp("safety-b")]);
  for (const user of [alice, bob]) {
    current.user = user;
    await getOrCreateProfile();
  }
  current.user = alice;
  expect((await SAVE_ABOUT(json("PATCH", { name: "Alice", username, bio: "", isPublic: true, sharesNotes: false, sharesGoals: false, allowsComments: true }))).status).toBe(204);
  current.user = bob;
  expect((await POST_COMMENT(json("POST", { body: "Rude words", sessionId: null }), { params: Promise.resolve({ username }) })).status).toBe(204);
});
afterAll(() => removeUsers([alice, bob]));

it("reports a comment, and shows reports to nobody but a moderator", async () => {
  current.user = alice;
  const [comment] = await comments();
  const report = { username: null, commentId: comment.id, reason: "abuse", details: "" };
  expect((await REPORT(json("POST", report))).status).toBe(204);
  expect((await REPORT(json("POST", { ...report, reason: "boring" }))).status).toBe(400);
  expect((await REPORT(json("POST", { ...report, username, commentId: null }))).status).toBe(404);
  expect(await loadReviewDesk()).toBeNull();
  expect((await REVIEW(json("PATCH", { decision: "hide" }), { params: Promise.resolve({ id: comment.id }) })).status).toBe(404);
  for (const table of ["reports", "moderators", "hidden_profiles"]) expect((await data(table, alice.jwt)).ok, table).toBe(false);
  expect((await data("moderators", alice.jwt, "POST", { user_id: alice.id })).ok).toBe(false);
  expect((await data("rpc/person_meant", alice.jwt, "POST", { handle: username, about_comment: null })).ok).toBe(false);
});

it("blocks whoever wrote a comment, both ways, and can undo it", async () => {
  current.user = alice;
  const [comment] = await comments();
  expect((await BLOCK(json("POST", { username: null, commentId: comment.id }))).status).toBe(204);
  expect(await comments()).toEqual([]);
  const [block] = await listBlocked();
  const undo = () => UNBLOCK(json("DELETE", {}), { params: Promise.resolve({ id: block.id }) });

  current.user = bob;
  expect(await getPerson(username)).toBeNull();
  expect((await explorePeople(username, 1)).people).toEqual([]);
  expect(await listBlocked()).toEqual([]);
  expect((await undo()).status).toBe(404);
  expect((await data("blocks", bob.jwt, "POST", { blocker_id: bob.id, blocked_id: alice.id })).ok).toBe(false);

  current.user = alice;
  expect((await undo()).status).toBe(204);
  expect(await comments()).toMatchObject([{ body: "Rude words", is_yours: false }]);
  current.user = bob;
  expect(await getPerson(username)).toMatchObject({ display_name: "Alice", is_hidden: false });
});
