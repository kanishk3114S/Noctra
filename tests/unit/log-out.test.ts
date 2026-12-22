/** Logging out with a MOCKED Neon Auth server. */
import { beforeEach, expect, it, vi } from "vitest";

import { logOut } from "@/features/auth/actions";

const jar = vi.hoisted(() => ({ getAll: () => [{ name: "__Secure-neon-auth.session_token" }, { name: "other" }], get: () => undefined, set: vi.fn() }));
const signOut = vi.hoisted(() => vi.fn());

vi.mock("next/headers", () => ({ cookies: async () => jar, headers: async () => new Headers() }));
vi.mock("@/lib/auth/server", () => ({ isAuthConfigured: () => true, getAuth: () => ({ signOut }) }));

beforeEach(() => {
  jar.set.mockClear();
  signOut.mockReset();
});

it.each([
  ["when Neon Auth answers", async () => ({})],
  ["when Neon Auth is down", async () => Promise.reject(new TypeError("fetch failed for cookie=secret"))],
])("clears our session cookies and goes to login %s", async (_, answer) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  signOut.mockImplementation(answer);
  await expect(logOut()).rejects.toMatchObject({ digest: expect.stringContaining("/login") });
  expect(jar.set).toHaveBeenCalledExactlyOnceWith("__Secure-neon-auth.session_token", "", expect.objectContaining({ maxAge: 0 }));
  expect(JSON.stringify(log.mock.calls)).not.toContain("secret");
  log.mockRestore();
});
