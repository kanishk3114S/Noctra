/**
 * REAL Neon integration. Creates two throwaway users on the branch in .env.local,
 * checks isolation through the live Data API, then deletes both. Use a
 * development branch. Fails, rather than skips, when a value is missing.
 */
import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { callAuth, data, password, removeUsers, signUp, type User } from "./users";

let alice: User;
let bob: User;

beforeAll(async () => {
  alice = await signUp("alice");
  bob = await signUp("bob");
});

afterAll(() => removeUsers([alice, bob]));

describe("live Neon project", () => {
  it("issues the claims the policies rely on", () => {
    const claims = JSON.parse(Buffer.from(alice.jwt.split(".")[1] ?? "", "base64url").toString());
    expect(claims).toMatchObject({ sub: alice.id, role: "authenticated" });
  });

  it("logs in with the right password only", async () => {
    expect((await callAuth("sign-in/email", { body: { email: alice.email, password } })).status).toBe(200);
    expect((await callAuth("sign-in/email", { body: { email: alice.email, password: "wrong-password" } })).status).toBe(401);
  });

  it("keeps each user to their own rows", async () => {
    const created = await data("profiles", alice.jwt, "POST", { display_name: "Alice" });
    expect(created.status, await created.clone().text()).toBe(201);
    expect(await created.json()).toMatchObject([{ id: alice.id }]);

    expect(await (await data("profiles?select=id", bob.jwt)).json()).toEqual([]);
    expect(await (await data(`profiles?id=eq.${alice.id}`, bob.jwt, "PATCH", { display_name: "Taken" })).json()).toEqual([]);
    expect(await (await data(`profiles?id=eq.${alice.id}`, bob.jwt, "DELETE")).json()).toEqual([]);
    expect((await data("profiles", bob.jwt, "POST", { id: randomUUID(), display_name: "Forged" })).status).toBe(403);
    expect(await (await data("profiles?select=display_name", alice.jwt)).json()).toEqual([{ display_name: "Alice" }]);
  });

  it("rejects requests without a valid token", async () => {
    expect((await data("profiles", null)).ok).toBe(false);
    expect((await data("profiles", "not.a.token")).ok).toBe(false);
  });

  it("ends the session on logout", async () => {
    await callAuth("sign-out", { cookie: alice.cookie, body: {} });
    expect(await (await callAuth("get-session", { cookie: alice.cookie })).json()).toBeNull();
  });
});
