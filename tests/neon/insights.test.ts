/** REAL Neon: what Insights reads and downloads, and that it is only ever one's own. */
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { GET as DOWNLOAD } from "@/app/api/export/[kind]/route";
import { GET } from "@/app/api/insights/route";
import { listSleepDays } from "@/features/sleep/sessions";
import { addDays } from "@/lib/dates/local-date";

import { data, removeUsers, signUp, type User } from "./users";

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

const read = (from: string, to: string) => GET(new NextRequest(`http://localhost:3000/api/insights?from=${from}&to=${to}`));
const download = (kind: string) => DOWNLOAD(new Request("http://localhost:3000"), { params: Promise.resolve({ kind }) });

let alice: User;
let bob: User;

beforeAll(async () => {
  [alice, bob] = await Promise.all([signUp("insights-a"), signUp("insights-b")]);
  for (const user of [alice, bob]) expect((await data("profiles", user.jwt, "POST", { display_name: "Test" })).status).toBe(201);
  // More rows than one page holds, so reading has to go back for the rest.
  const nights = Array.from({ length: 1005 }, (_, index) => {
    const date = addDays("2023-01-01", index);
    return { sleep_date: date, start_at: `${date}T00:30:00Z`, end_at: `${date}T07:30:00Z`, timezone: "UTC", session_type: "main" };
  });
  expect((await data("sleep_sessions", alice.jwt, "POST", nights)).status).toBe(201);
  const goal: [{ id: string }] = await (await data("goals", alice.jwt, "POST", { name: "=Read", icon: "book", color: "sea", tracking_type: "boolean" })).json();
  const entries = ["2023-01-01", "2023-02-01"].map((entry_date) => ({ goal_id: goal[0].id, entry_date, value: 1 }));
  expect((await data("goal_entries", alice.jwt, "POST", entries)).status).toBe(201);
}, 60_000);
afterAll(() => removeUsers([alice, bob]));
beforeEach(() => {
  current.user = alice;
});

it("reads exactly the dates asked for", async () => {
  const response = await read("2023-01-01", "2023-01-31");
  expect(response.headers.get("cache-control")).toContain("no-store");
  const { sleep, goalDays } = await response.json();
  expect(sleep).toHaveLength(31);
  expect(sleep[0]).toEqual({ date: "2023-01-01", minutes: 420, bedtime: 30, waking: 450, isNight: true });
  expect(goalDays).toMatchObject([{ entry_date: "2023-01-01", value: 1 }]);
});

it("reads and downloads every page", async () => {
  expect(await listSleepDays("2023-01-01")).toHaveLength(1005);
  const response = await download("sleep");
  expect(response.headers.get("content-disposition")).toContain("noctra-sleep.csv");
  expect((await response.text()).trimEnd().split("\r\n")).toHaveLength(1006);
  expect(await (await download("goals")).text()).toContain("2023-02-01,'=Read,1,1,done (1) or not (0),Yes,");
  // Over a thousand rows cross the ocean twice here, which can take most of a minute.
}, 90_000);

it("refuses bad ranges, unknown files and signed-out visitors", async () => {
  for (const [from, to] of [["2023-02-01", "2023-01-01"], ["2020-01-01", "2023-01-01"], ["x", "2023-01-01"]]) expect((await read(from, to)).status).toBe(400);
  expect((await download("passwords")).status).toBe(400);
  current.user = null;
  expect((await read("2023-01-01", "2023-01-31")).status).toBe(401);
  expect((await download("sleep")).status).toBe(401);
});

it("gives another user nothing of it", async () => {
  current.user = bob;
  expect(await (await read("2023-01-01", "2023-12-31")).json()).toEqual({ sleep: [], goalDays: [] });
  for (const kind of ["sleep", "goals"]) expect((await (await download(kind)).text()).trimEnd().split("\r\n")).toHaveLength(1);
});
