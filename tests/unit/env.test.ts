import { describe, expect, it } from "vitest";

import { parsePublicEnv } from "@/lib/env";

describe("parsePublicEnv", () => {
  it("accepts a complete configuration", () => {
    const env = { NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-key" };
    expect(parsePublicEnv(env)).toEqual(env);
  });

  it("names what is wrong without printing the value", () => {
    const env = { NEXT_PUBLIC_SUPABASE_URL: "not-a-url-secret" };
    expect(() => parsePublicEnv(env)).toThrow(/NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
    expect(() => parsePublicEnv(env)).not.toThrow(/not-a-url-secret/);
  });
});
