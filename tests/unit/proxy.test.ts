/** Route protection with a MOCKED Neon Auth server: fetch is replaced. */
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PROTECTED = ["/dashboard", "/sleep", "/goals", "/goals/123", "/insights", "/settings", "/explore", "/people/someone", "/reports", "/a-route-added-later"];
const PUBLIC = ["/", "/login", "/signup", "/forgot-password", "/reset-password", "/account-deleted"];
const COOKIE = "__Secure-neon-auth.session_token=token";

async function visit(path: string, cookie?: string) {
  const { default: proxy } = await import("@/proxy");
  const response = await proxy(new NextRequest(`http://localhost:3000${path}`, { headers: cookie ? { cookie } : {} }));
  const location = response.headers.get("location");
  return location ? new URL(location).pathname : "allowed";
}

const upstream = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("fetch", upstream);
  vi.stubEnv("NEON_AUTH_BASE_URL", "https://auth.example.test/neondb/auth");
  vi.stubEnv("NEON_AUTH_COOKIE_SECRET", "x".repeat(32));
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  upstream.mockReset();
});

describe("proxy", () => {
  it("sends signed-out visitors to login, including on routes added later", async () => {
    for (const path of PROTECTED) expect(await visit(path), path).toBe("/login");
    for (const path of PUBLIC) expect(await visit(path), path).toBe("allowed");
  });

  it("answers signed-out API calls with a 401 they can read, configured or not", async () => {
    const call = async () => {
      const { default: proxy } = await import("@/proxy");
      return proxy(new NextRequest("http://localhost:3000/api/sleep-sessions", { method: "POST" }));
    };
    expect((await call()).status).toBe(401);
    vi.stubEnv("NEON_AUTH_COOKIE_SECRET", "");
    const response = await call();
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ message: expect.stringContaining("signed out") });
  });

  it("lets a session Neon confirms through", async () => {
    const expiresAt = new Date(Date.now() + 3_600_000).toISOString();
    upstream.mockImplementation(async () =>
      Response.json({ session: { id: "s", token: "token", userId: "u", expiresAt }, user: { id: "u", email: "a@example.test", name: "A" } }),
    );
    expect(await visit("/dashboard", COOKIE)).toBe("allowed");
  });

  it("refuses a session cookie Neon rejects, and stays closed when Neon is down", async () => {
    upstream.mockImplementation(async () => Response.json(null));
    expect(await visit("/dashboard", COOKIE)).toBe("/login");
    upstream.mockImplementation(async () => {
      throw new TypeError("fetch failed", { cause: { code: "ECONNREFUSED" } });
    });
    expect(await visit("/dashboard", COOKIE)).toBe("/login");
  });

  it("stays closed when auth is not configured", async () => {
    vi.stubEnv("NEON_AUTH_COOKIE_SECRET", "");
    expect(await visit("/dashboard", COOKIE)).toBe("/login");
    expect(await visit("/login")).toBe("allowed");
  });
});
