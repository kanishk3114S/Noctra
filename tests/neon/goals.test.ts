/**
 * REAL Neon: the goal API routes and queries, against the live Data API. Only
 * the sign-in cookie is replaced, by the token of a throwaway user.
 */
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { DELETE as CLEAR, GET as GET_DAY, PUT } from "@/app/api/goals/[id]/entries/[date]/route";
import { DELETE, PATCH } from "@/app/api/goals/[id]/route";
import { POST } from "@/app/api/goals/route";
import { listGoalDays, listGoals, listRecentEntries } from "@/features/goals/goals";

import { removeUsers, signUp, type User } from "./users";

const current = vi.hoisted(() => ({ user: null as { id: string; email: string; jwt: string } | null }));

// Each user has their own session cookie, so a remembered token can never cross over unnoticed.
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => current.user && { value: current.user.id } }) }));
vi.mock("@/lib/auth/server", () => ({
  isAuthConfigured: () => true,
  getAuth: () => ({ token: async () => ({ data: { token: current.user?.jwt } }) }),
}));
vi.mock("@/lib/auth/session", () => {
  const user = () => current.user && { ...current.user, name: "Test" };
  return { getSessionUser: async () => user(), requireUser: async () => user() };
});

const reading = { name: "Read", description: "", icon: "book", color: "sea", trackingType: "duration", target: 30, unit: "" };
const DAY = "2026-03-10";

const request = (method: string, body?: unknown, origin = "http://localhost:3000") =>
  new Request("http://localhost:3000/api/goals", { method, headers: { host: "localhost:3000", origin }, body: body ? JSON.stringify(body) : undefined });
const on = (id: string) => ({ params: Promise.resolve({ id }) });
const onDay = (id: string, date = DAY) => ({ params: Promise.resolve({ id, date }) });
const onlyGoal = async () => {
  const [goal, ...others] = await listGoals();
  if (!goal || others.length > 0) throw new Error("Expected exactly one goal");
  return goal;
};

let alice: User;
let bob: User;

beforeAll(async () => {
  [alice, bob] = await Promise.all([signUp("goal-a"), signUp("goal-b")]);
});
afterAll(() => removeUsers([alice, bob]));
beforeEach(() => {
  current.user = alice;
});

it("creates a goal for the signed-in user, and refuses bad ones", async () => {
  expect((await POST(request("POST", reading))).status).toBe(201);
  expect(await onlyGoal()).toMatchObject({ user_id: alice.id, name: "Read", description: null, tracking_type: "duration", target_value: 30, unit: null, archived_at: null });

  const noTarget = await POST(request("POST", { ...reading, target: null }));
  expect(noTarget.status).toBe(400);
  expect(await noTarget.json()).toMatchObject({ field: "target" });
  expect((await POST(request("POST", { ...reading, user_id: bob.id }))).status).toBe(400);
  expect((await POST(request("POST", reading, "https://evil.example"))).status).toBe(403);
  current.user = null;
  expect((await POST(request("POST", reading))).status).toBe(401);
});

it("records a day once however often it is sent, and keeps the note", async () => {
  const { id } = await onlyGoal();
  expect((await PUT(request("PUT", { value: 20, note: "Chapter 3" }), onDay(id))).status).toBe(204);
  expect((await PUT(request("PUT", { value: 35 }), onDay(id))).status).toBe(204);
  expect((await PUT(request("PUT", { value: 35 }), onDay(id))).status).toBe(204);
  expect(await listGoalDays({ goalId: id })).toEqual([{ goal_id: id, entry_date: DAY, value: 35 }]);
  expect(await (await GET_DAY(request("GET"), onDay(id))).json()).toMatchObject({ value: 35, note: "Chapter 3" });
  expect((await PUT(request("PUT", { value: 0, note: "" }), onDay(id, "2026-03-11"))).status).toBe(204);
  expect(await listRecentEntries(5)).toMatchObject([{ value: 0, note: null }, { value: 35 }]);
  expect(await listGoalDays({ from: "2026-03-11" })).toHaveLength(1);
});

it("refuses amounts and days that make no sense", async () => {
  const { id } = await onlyGoal();
  for (const value of [-1, 1.5, 1441, "20"]) expect((await PUT(request("PUT", { value }), onDay(id))).status).toBe(400);
  expect((await PUT(request("PUT", { value: 10 }), onDay(id, "2099-01-01"))).status).toBe(400);
  expect((await PUT(request("PUT", { value: 10 }), onDay(id, "2026-02-30"))).status).toBe(404);
  expect((await PUT(request("PUT", { value: 10 }), onDay("not-an-id"))).status).toBe(404);
});

it("edits, archives and restores without touching recorded days", async () => {
  const { id } = await onlyGoal();
  expect((await PATCH(request("PATCH", { ...reading, name: "Read more", target: 45 }), on(id))).status).toBe(204);
  expect((await PATCH(request("PATCH", { ...reading, trackingType: "count", target: 5 }), on(id))).status).toBe(404);
  expect((await PATCH(request("PATCH", { archived: true }), on(id))).status).toBe(204);
  expect(await onlyGoal()).toMatchObject({ name: "Read more", target_value: 45, tracking_type: "duration", archived_at: expect.any(String) });
  expect((await PATCH(request("PATCH", { archived: "yes" }), on(id))).status).toBe(400);
  expect((await PATCH(request("PATCH", { archived: false }), on(id))).status).toBe(204);
  expect((await onlyGoal()).archived_at).toBeNull();
  expect(await listGoalDays({ goalId: id })).toHaveLength(2);
});

it("keeps another user out of a goal and its days", async () => {
  const { id } = await onlyGoal();
  current.user = bob;
  expect(await listGoals()).toEqual([]);
  expect(await listGoalDays({ goalId: id })).toEqual([]);
  expect(await listRecentEntries(5, id)).toEqual([]);
  expect(await (await GET_DAY(request("GET"), onDay(id))).json()).toBeNull();
  expect((await PUT(request("PUT", { value: 5 }), onDay(id))).status).toBe(404);
  expect((await PATCH(request("PATCH", reading), on(id))).status).toBe(404);
  expect((await PATCH(request("PATCH", { archived: true }), on(id))).status).toBe(404);
  expect((await DELETE(request("DELETE"), on(id))).status).toBe(404);
  // Answers the same as for a day that was never recorded, and removes nothing.
  expect((await CLEAR(request("DELETE"), onDay(id))).status).toBe(204);

  current.user = alice;
  expect(await listGoalDays({ goalId: id })).toHaveLength(2);
});

it("clears one day, then deletes the goal with the rest", async () => {
  const { id } = await onlyGoal();
  expect((await CLEAR(request("DELETE"), onDay(id))).status).toBe(204);
  expect(await listGoalDays({ goalId: id })).toMatchObject([{ entry_date: "2026-03-11" }]);
  expect((await DELETE(request("DELETE"), on(id))).status).toBe(204);
  expect(await listGoals()).toEqual([]);
  expect(await listRecentEntries(5)).toEqual([]);
  expect((await DELETE(request("DELETE"), on(id))).status).toBe(404);
});
