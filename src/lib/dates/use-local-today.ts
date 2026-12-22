"use client";

import { useSyncExternalStore } from "react";

import { toLocalIsoDate } from "./local-date";

function subscribe(onChange: () => void) {
  // Re-read when the tab is shown again and once a minute, so a dashboard left
  // open overnight moves on to the new day.
  const interval = window.setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(interval);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/**
 * Today's date in the browser's timezone, or null while server rendering. The
 * server cannot know the user's local date until profiles store a timezone.
 */
export function useLocalToday(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => toLocalIsoDate(new Date()),
    () => null,
  );
}
