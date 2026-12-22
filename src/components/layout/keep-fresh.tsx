"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { markPagesHeld } from "./forget-pages";

const FRESH_MS = 5 * 60_000;
/** Long enough that someone clicking through the menu isn't slowed by it. */
const SETTLE_MS = 2000;

/**
 * Pages open from the browser's memory at once. When that memory is over five
 * minutes old, this reads everything again in the background, soon after a page
 * change or coming back to the tab. It picks up changes from other devices.
 */
export function KeepFresh() {
  const pathname = usePathname();
  const router = useRouter();
  const readAt = useRef<number | null>(null);

  useEffect(() => {
    markPagesHeld();
    readAt.current ??= Date.now();
    let timer: number | undefined;
    function refreshIfOld() {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        // Offline, what is on screen is the best there is.
        if (document.hidden || !navigator.onLine || Date.now() - (readAt.current ?? 0) < FRESH_MS) return;
        readAt.current = Date.now();
        router.refresh();
      }, SETTLE_MS);
    }
    refreshIfOld();
    document.addEventListener("visibilitychange", refreshIfOld);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refreshIfOld);
    };
  }, [pathname, router]);

  return null;
}
