import { describe, expect, it } from "vitest";

import { commentSchema, seenSchema } from "@/features/community/comment";
import { exploreHref, readExplore } from "@/features/community/explore-url";
import { aboutSchema, isJpeg, isUsername } from "@/features/profile/about";

const about = { name: " Sam ", username: "", bio: " ", isPublic: false, sharesNotes: false, sharesGoals: false, allowsComments: true };
const accepts = (change: object) => aboutSchema.safeParse({ ...about, ...change }).success;

describe("profile", () => {
  it("trims, and stores an empty username or bio as nothing", () => {
    expect(aboutSchema.parse(about)).toMatchObject({ name: "Sam", username: null, bio: null });
    expect(aboutSchema.parse({ ...about, username: "Night_Owl7" })).toMatchObject({ username: "night_owl7" });
  });
  it("needs a username before it can be public", () => {
    const result = aboutSchema.safeParse({ ...about, isPublic: true });
    expect(result.error?.issues[0].path).toEqual(["username"]);
    expect(accepts({ isPublic: true, username: "sam_s" })).toBe(true);
  });
  it("refuses bad names, long text and fields it doesn't know", () => {
    for (const change of [{ name: " " }, { name: "x".repeat(81) }, { username: "ab" }, { username: "a-b-c" }, { username: "x".repeat(25) }, { bio: "x".repeat(281) }, { id: "someone" }]) {
      expect(accepts(change), JSON.stringify(change)).toBe(false);
    }
    expect(["sam_s", "../x", "Sam", "a%b"].map(isUsername)).toEqual([true, false, false, false]);
  });
  it("tells a JPEG by its bytes", () => {
    expect(isJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
    expect(isJpeg(new TextEncoder().encode("<svg onload=alert(1)>"))).toBe(false);
    expect(isJpeg(new Uint8Array())).toBe(false);
  });
});

it("takes comments with words in them, on a night or a profile", () => {
  const ok = (value: object) => commentSchema.safeParse({ body: "Hi", sessionId: null, ...value }).success;
  expect(ok({})).toBe(true);
  expect(ok({ sessionId: "11111111-1111-4111-8111-111111111111" })).toBe(true);
  for (const change of [{ body: "  " }, { body: "x".repeat(1001) }, { sessionId: "1" }, { authorId: "someone" }]) expect(ok(change), JSON.stringify(change)).toBe(false);
  // As the Data API writes it, down to the microsecond.
  expect(seenSchema.safeParse({ until: "2026-12-22T10:00:00.123456+00:00" }).success).toBe(true);
});

it("keeps a search and page in the address of Explore", () => {
  expect([exploreHref(""), exploreHref(" a&b "), exploreHref("sam", 2)]).toEqual(["/explore", "/explore?q=a%26b", "/explore?q=sam&page=2"]);
  expect(readExplore({ q: " sam ", page: "2" })).toEqual({ search: "sam", page: 2 });
  for (const page of ["0", "-1", "1.5", "x", "99999", undefined, ["2", "3"]]) expect(readExplore({ page }).page).toBe(1);
});
