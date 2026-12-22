"use client";

import { useEffect } from "react";

/** Whether this tab may still hold someone's pages, on screen or kept in memory. */
let isHoldingPages = false;

export const markPagesHeld = () => {
  isHoldingPages = true;
};

/**
 * Next.js keeps visited pages in the tab, hidden, even after logging out. On a
 * page for signed-out people this reloads once, so nothing of the last person
 * is left for the next one.
 */
export function ForgetPages() {
  useEffect(() => {
    if (isHoldingPages) window.location.reload();
  }, []);
  return null;
}
