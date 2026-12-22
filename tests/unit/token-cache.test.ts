import { describe, expect, it } from "vitest";

import { createTokenCache } from "@/lib/data-api/token-cache";

const START = 1_800_000_000_000;
const tokenFor = (seconds: number, name = "a") => `${name}.${Buffer.from(JSON.stringify({ exp: START / 1000 + seconds })).toString("base64url")}.sig`;

function setUp() {
  let time = START;
  return { cache: createTokenCache(() => time), pass: (seconds: number) => (time += seconds * 1000) };
}

describe("remembering access tokens", () => {
  it("gives a session its own token, for a minute", () => {
    const { cache, pass } = setUp();
    cache.set("alice", tokenFor(900, "a"));
    cache.set("bob", tokenFor(900, "b"));
    expect(cache.get("alice")).toBe(tokenFor(900, "a"));
    expect(cache.get("bob")).toBe(tokenFor(900, "b"));
    expect(cache.get("carol")).toBeNull();
    pass(60);
    expect(cache.get("alice")).toBeNull();
  });
  it("never hands out one that is about to run out, or doesn't say when", () => {
    const { cache, pass } = setUp();
    cache.set("soon", tokenFor(20));
    cache.set("odd", "not-a-token");
    cache.set("later", tokenFor(50));
    expect([cache.get("soon"), cache.get("odd")]).toEqual([null, null]);
    pass(20);
    expect(cache.get("later")).toBeNull();
  });
  it("forgets on logging out, and doesn't grow without end", () => {
    const { cache } = setUp();
    cache.set("alice", tokenFor(900));
    cache.forget("alice");
    expect(cache.get("alice")).toBeNull();
    for (let index = 0; index <= 1000; index++) cache.set(`s${index}`, tokenFor(900));
    expect([cache.get("s0"), cache.get("s1000")]).toEqual([null, tokenFor(900)]);
  });
});
