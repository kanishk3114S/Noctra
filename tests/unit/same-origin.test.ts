import { describe, expect, it } from "vitest";

import { isSameOrigin } from "@/lib/http/same-origin";

const accepts = (headers: Record<string, string>) => isSameOrigin(new Request("https://noctra.test/api/goals", { method: "POST", headers }));
const origin = "https://noctra.test";

describe("isSameOrigin", () => {
  it("accepts our own pages and refuses other sites", () => {
    expect(accepts({ origin, host: "noctra.test" })).toBe(true);
    for (const other of ["https://evil.test", "https://noctra.test:8443", "https://noctra.test.evil.test"]) expect(accepts({ origin: other, host: "noctra.test" }), other).toBe(false);
  });
  it("refuses a missing or malformed origin, and a missing host", () => {
    expect(accepts({ host: "noctra.test" })).toBe(false);
    for (const broken of ["null", "noctra.test", "https://"]) expect(accepts({ origin: broken, host: "noctra.test" }), broken).toBe(false);
    expect(accepts({ origin })).toBe(false);
  });
  it("trusts the forwarded host over the internal one", () => {
    expect(accepts({ origin, host: "internal:3000", "x-forwarded-host": "noctra.test" })).toBe(true);
    expect(accepts({ origin, host: "noctra.test", "x-forwarded-host": "evil.test" })).toBe(false);
  });
  it("uses only the first of several forwarded hosts", () => {
    for (const hosts of ["noctra.test, edge.internal", " noctra.test ,edge.internal,other"]) expect(accepts({ origin, host: "internal:3000", "x-forwarded-host": hosts }), hosts).toBe(true);
    expect(accepts({ origin, host: "internal:3000", "x-forwarded-host": "edge.internal, noctra.test" })).toBe(false);
  });
  it("falls back to the host when the first forwarded value is empty", () => {
    expect(accepts({ origin, host: "noctra.test", "x-forwarded-host": "" })).toBe(true);
    expect(accepts({ origin, host: "noctra.test", "x-forwarded-host": ", evil.test" })).toBe(true);
  });
});
