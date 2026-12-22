/**
 * REAL Neon: the app's own API routes and queries, against the live Data API.
 * Only the sign-in cookie is replaced, by the token of a throwaway user.
 */
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { DELETE, PATCH } from "@/app/api/sleep-sessions/[id]/route";
import { GET as GET_DAYS } from "@/app/api/sleep-days/route";
import { GET, POST } from "@/app/api/sleep-sessions/route";
import { getOrCreateProfile } from "@/features/profile/profile";
import { listSessions, listSleepDays } from "@/features/sleep/sessions";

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

const night = { sleepDate: "2026-03-10", bedtime: "23:30", waking: "07:30", timezone: "Asia/Calcutta", type: "main", quality: 4, note: "Slept well" };

function request(method: string, body?: unknown, origin = "http://localhost:3000") {
  return new Request("http://localhost:3000/api/sleep-sessions", { method, headers: { host: "localhost:3000", origin }, body: body ? JSON.stringify(body) : undefined });
}
const on = (id: string) => ({ params: Promise.resolve({ id }) });
const latest = async () => (await listSessions({ limit: 10 })).sessions;

let alice: User;
let bob: User;

beforeAll(async () => {
  [alice, bob] = await Promise.all([signUp("sleep-a"), signUp("sleep-b")]);
});
afterAll(() => removeUsers([alice, bob]));
beforeEach(() => {
  current.user = alice;
});

it("saves a night and creates the profile, without choosing a timezone for it", async () => {
  expect((await POST(request("POST", night))).status).toBe(204);
  const [saved] = await latest();
  expect(saved).toMatchObject({ user_id: alice.id, sleep_date: "2026-03-10", timezone: "Asia/Calcutta", session_type: "main", quality: 4, note: "Slept well" });
  expect(new Date(saved.start_at).toISOString()).toBe("2026-03-09T18:00:00.000Z");
  expect(await getOrCreateProfile()).toMatchObject({ timezone: null });
});

it("refuses overlaps by name, but takes a nap and adds it to the day", async () => {
  const overlap = await POST(request("POST", { ...night, bedtime: "06:00", waking: "08:00", type: "nap" }));
  expect(overlap.status).toBe(409);
  expect(await overlap.json()).toMatchObject({ message: expect.stringContaining("night ending March 10, 11:30 PM to 7:30 AM") });

  expect((await POST(request("POST", { ...night, bedtime: "14:00", waking: "15:00", type: "nap", quality: null, note: "" }))).status).toBe(204);
  expect(await listSleepDays("2026-01-01")).toEqual([{ date: "2026-03-10", minutes: 540 }]);
  expect(await listSleepDays("2026-03-11")).toEqual([]);
});

it("reads one day and one year for the heatmap, only for their owner", async () => {
  const read = (path: string) => new NextRequest(`http://localhost:3000/api/${path}`);
  const day = await GET(read("sleep-sessions?date=2026-03-10"));
  expect(day.headers.get("cache-control")).toContain("no-store");
  expect(await day.json()).toMatchObject([{ session_type: "main" }, { session_type: "nap" }]);
  expect(await (await GET(read("sleep-sessions?date=2026-03-11"))).json()).toEqual([]);
  expect(await (await GET_DAYS(read("sleep-days?year=2026"))).json()).toEqual([{ date: "2026-03-10", minutes: 540 }]);
  expect(await (await GET_DAYS(read("sleep-days?year=2025"))).json()).toEqual([]);
  expect((await GET(read("sleep-sessions?date=2026-02-30"))).status).toBe(400);
  expect((await GET_DAYS(read("sleep-days?year=abc"))).status).toBe(400);

  current.user = bob;
  expect(await (await GET(read("sleep-sessions?date=2026-03-10"))).json()).toEqual([]);
  expect(await (await GET_DAYS(read("sleep-days?year=2026"))).json()).toEqual([]);
  current.user = null;
  expect((await GET(read("sleep-sessions?date=2026-03-10"))).status).toBe(401);
});

it("edits a night in place and pages through history", async () => {
  const saved = (await latest()).find(({ session_type }) => session_type === "main");
  if (!saved) throw new Error("The night is missing");
  expect((await PATCH(request("PATCH", { ...night, waking: "08:00", note: "" }), on(saved.id))).status).toBe(204);
  expect((await PATCH(request("PATCH", { ...night, waking: "14:30" }), on(saved.id))).status).toBe(409);

  const first = await listSessions({ limit: 1 });
  expect(first).toMatchObject({ hasMore: true, sessions: [{ session_type: "nap" }] });
  const older = await listSessions({ limit: 1, before: first.sessions[0].end_at });
  expect(older).toMatchObject({ hasMore: false, sessions: [{ id: saved.id, note: null }] });
});

it("turns away bad input, other sites and signed-out callers", async () => {
  expect((await POST(request("POST", { ...night, sleepDate: "2099-01-01" }))).status).toBe(400);
  expect((await POST(request("POST", { ...night, user_id: bob.id }))).status).toBe(400);
  expect((await POST(request("POST"))).status).toBe(400);
  expect((await POST(request("POST", night, "https://evil.example"))).status).toBe(403);
  expect((await DELETE(request("DELETE"), on("not-an-id"))).status).toBe(404);
  current.user = null;
  expect((await POST(request("POST", night))).status).toBe(401);
});

it("keeps another user out, then lets the owner delete", async () => {
  const sessions = await latest();
  current.user = bob;
  expect(await latest()).toEqual([]);
  expect((await PATCH(request("PATCH", night), on(sessions[0].id))).status).toBe(404);
  expect((await DELETE(request("DELETE"), on(sessions[0].id))).status).toBe(404);

  current.user = alice;
  expect(await latest()).toHaveLength(sessions.length);
  for (const { id } of sessions) expect((await DELETE(request("DELETE"), on(id))).status).toBe(204);
  expect(await latest()).toEqual([]);
  expect((await DELETE(request("DELETE"), on(sessions[0].id))).status).toBe(404);
});
