/** REAL Neon: preferences, password change and account deletion, with throwaway users. */
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { PATCH } from "@/app/api/profile/route";
import { getOrCreateProfile } from "@/features/profile/profile";

import { callAuth, data, password, removeUsers, signUp, type User } from "./users";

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

const request = (body: unknown, origin = "http://localhost:3000") =>
  new Request("http://localhost:3000/api/profile", { method: "PATCH", headers: { host: "localhost:3000", origin }, body: JSON.stringify(body) });
const preferences = { name: "Sam", sleepTarget: 450, timezone: "Asia/Calcutta" };
const logIn = (user: User, secret: string) => callAuth("sign-in/email", { body: { email: user.email, password: secret } });

let alice: User;
let bob: User;

beforeAll(async () => {
  [alice, bob] = await Promise.all([signUp("settings-a"), signUp("settings-b")]);
});
afterAll(() => removeUsers([alice, bob]));
beforeEach(() => {
  current.user = alice;
});

it("saves preferences for the signed-in user only", async () => {
  current.user = bob;
  await getOrCreateProfile();
  current.user = alice;
  expect((await PATCH(request(preferences))).status).toBe(204);
  expect(await getOrCreateProfile()).toMatchObject({ display_name: "Sam", sleep_target_minutes: 450, timezone: "Asia/Calcutta" });
  expect((await PATCH(request({ ...preferences, timezone: null }))).status).toBe(204);
  expect(await getOrCreateProfile()).toMatchObject({ timezone: null });
  current.user = bob;
  expect(await getOrCreateProfile()).toMatchObject({ display_name: "Test", sleep_target_minutes: 480 });
});

it("refuses bad values, other sites and signed-out visitors", async () => {
  const low = await PATCH(request({ ...preferences, sleepTarget: 10 }));
  expect(low.status).toBe(400);
  expect(await low.json()).toMatchObject({ field: "sleepTarget" });
  expect((await PATCH(request({ ...preferences, id: bob.id }))).status).toBe(400);
  expect((await PATCH(request(preferences, "https://evil.example"))).status).toBe(403);
  current.user = null;
  expect((await PATCH(request(preferences))).status).toBe(401);
});

it("changes a password only with the current one, and logs other devices out", async () => {
  const next = `${password}-2`;
  const elsewhere = (await logIn(alice, password)).headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
  const change = (currentPassword: string) => callAuth("change-password", { cookie: alice.cookie, body: { currentPassword, newPassword: next, revokeOtherSessions: true } });
  expect((await change("not-the-password")).status).toBe(400);
  expect((await change(password)).status).toBe(200);
  expect(await (await callAuth("get-session", { cookie: elsewhere })).json()).toBeNull();
  expect((await logIn(alice, password)).status).toBe(401);
  expect((await logIn(alice, next)).status).toBe(200);
});

it("deletes the login and every row, for the caller alone", async () => {
  const session = (await logIn(alice, `${password}-2`)).headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
  const night = { sleep_date: "2026-03-10", start_at: "2026-03-09T23:00Z", end_at: "2026-03-10T07:00Z", timezone: "UTC", session_type: "main" };
  for (const user of [alice, bob]) expect((await data("sleep_sessions", user.jwt, "POST", night)).status).toBe(201);

  expect((await data("rpc/delete_account", null, "POST", {})).ok).toBe(false);
  const deleted = await data("rpc/delete_account", alice.jwt, "POST", {});
  expect(deleted.ok, await deleted.clone().text()).toBe(true);

  // The token outlives the login by minutes, so it is the strictest way to look.
  for (const table of ["profiles", "sleep_sessions"]) expect(await (await data(table, alice.jwt)).json(), table).toEqual([]);
  expect((await logIn(alice, `${password}-2`)).status).toBe(401);
  expect(await (await callAuth("get-session", { cookie: session })).json()).toBeNull();
  // Without a new token, a device still open can't write anything back.
  expect((await callAuth("token", { cookie: session })).ok).toBe(false);

  expect(await (await data("sleep_sessions?select=user_id", bob.jwt)).json()).toEqual([{ user_id: bob.id }]);
  expect((await logIn(bob, password)).status).toBe(200);
});
