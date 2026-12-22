/** Throwaway users on the branch in .env.local, for the live tests only. */
import { randomBytes, randomUUID } from "node:crypto";

import { Client } from "pg";
import { expect } from "vitest";

const ORIGIN = "http://localhost:3000";
const runId = randomUUID();
export const password = randomBytes(18).toString("base64url");

export type User = { email: string; cookie: string; id: string; jwt: string };

export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Fill in .env.local first.`);
  return value;
}

const authUrl = (path: string) => `${env("NEON_AUTH_BASE_URL").replace(/\/$/, "")}/${path}`;

export function callAuth(path: string, init: { cookie?: string; body?: unknown } = {}) {
  return fetch(authUrl(path), {
    method: init.body ? "POST" : "GET",
    headers: { Origin: ORIGIN, "Content-Type": "application/json", ...(init.cookie ? { Cookie: init.cookie } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
}

const cookiesFrom = (response: Response) => response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");

export async function signUp(label: string): Promise<User> {
  const email = `noctra-test-${label}-${runId}@example.com`;
  const response = await callAuth("sign-up/email", { body: { email, password, name: `Test ${label}` } });
  expect(response.status, await response.clone().text()).toBe(200);
  const cookie = cookiesFrom(response);
  const session = await callAuth("get-session", { cookie });
  const jwt = session.headers.get("set-auth-jwt");
  if (!jwt) throw new Error("No JWT. If email verification at sign-up is on, turn it off for this test branch.");
  const body: { user: { id: string } } = await session.json();
  return { email, cookie, id: body.user.id, jwt };
}

export function data(path: string, jwt: string | null, method = "GET", body?: unknown) {
  return fetch(`${env("NEON_DATA_API_URL").replace(/\/$/, "")}/${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

/** Removes only the addresses this run created, with everything they own. */
export async function removeUsers(users: (User | undefined)[]) {
  const emails = users.flatMap((user) => (user ? [user.email] : []));
  const client = new Client({ connectionString: env("DATABASE_URL_UNPOOLED") });
  await client.connect();
  try {
    await client.query(`delete from profiles where id::text in (select id::text from neon_auth."user" where email = any($1))`, [emails]);
    await client.query(`delete from neon_auth."user" where email = any($1)`, [emails]);
  } finally {
    await client.end();
  }
}
