"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

import { chooseTheme, getThemeChoice, subscribeToTheme } from "./theme-state";

const CHOICES = [
  { value: "system", label: "Same theme as this device", icon: Monitor },
  { value: "light", label: "Light theme", icon: Sun },
  { value: "dark", label: "Dark theme", icon: Moon },
] as const;

/** Three choices side by side, or stacked where the sidebar is collapsed. */
export function ThemeToggle({ className }: { className?: string }) {
  // The server can't know the choice, so nothing is marked until the browser says.
  const choice = useSyncExternalStore(subscribeToTheme, getThemeChoice, () => null);

  return (
    <div role="group" aria-label="Theme" className={cn("grid grid-cols-3 gap-0.5 rounded-md border bg-background p-0.5", className)}>
      {CHOICES.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={choice === value}
          onClick={() => chooseTheme(value)}
          className="grid h-8 min-w-9 place-items-center rounded-sm text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-nav-active aria-pressed:text-nav-active-foreground aria-pressed:inset-ring aria-pressed:inset-ring-nav-active-bar pointer-coarse:h-10 pointer-coarse:min-w-11"
        >
          <Icon aria-hidden className="size-4" strokeWidth={1.5} />
        </button>
      ))}
    </div>
  );
}
