import { afterEach, describe, expect, it, vi } from "vitest";

import { resolveTheme, THEME_INIT_SCRIPT, toThemeChoice } from "@/components/layout/theme-state";

afterEach(() => vi.unstubAllGlobals());

/** Runs the inline script the way a page does, and returns the theme it set. */
function themeBeforePaint(saved: string | null | Error, deviceIsLight: boolean) {
  const dataset: Record<string, string> = {};
  vi.stubGlobal("document", { documentElement: { dataset } });
  vi.stubGlobal("matchMedia", () => ({ matches: deviceIsLight }));
  vi.stubGlobal("localStorage", {
    getItem: () => {
      if (saved instanceof Error) throw saved;
      return saved;
    },
  });
  new Function(THEME_INIT_SCRIPT)();
  return dataset.theme;
}

describe("theme", () => {
  it("follows a choice, and the device when there is none", () => {
    expect([resolveTheme("light", false), resolveTheme("dark", true), resolveTheme("system", true), resolveTheme("system", false)]).toEqual(["light", "dark", "light", "dark"]);
    expect([null, "", "blue", "system"].map(toThemeChoice)).toEqual(Array(4).fill("system"));
  });
  it("sets the same theme before the first paint", () => {
    for (const saved of [null, "system", "light", "dark", "blue"])
      for (const light of [true, false]) expect(themeBeforePaint(saved, light), `${saved} ${light}`).toBe(resolveTheme(toThemeChoice(saved), light));
  });
  it("still picks one when storage is blocked", () => {
    expect(themeBeforePaint(new Error("blocked"), true)).toBe("light");
  });
});
