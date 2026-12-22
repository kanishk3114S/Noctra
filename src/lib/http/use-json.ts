"use client";

import { useEffect, useState } from "react";

import { SIGNED_OUT } from "./messages";

const LOAD_FAILED = "This couldn't load. Check your connection and try again.";

type Loaded<T> = { url: string; data?: T; error?: string };

/**
 * Reads our own API from the browser. Null loads nothing. A new `version` reads
 * again while the last answer stays up, so a save never blanks the screen.
 */
export function useJson<T>(url: string | null, version?: unknown) {
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const finish = (result: Loaded<T>) => {
      if (!controller.signal.aborted) setLoaded(result);
    };
    fetch(url, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return finish({ url, error: response.status === 401 ? SIGNED_OUT : LOAD_FAILED });
        const data: T = await response.json();
        finish({ url, data });
      })
      .catch(() => finish({ url, error: LOAD_FAILED }));
    return () => controller.abort();
  }, [url, version, attempt]);

  const current = loaded?.url === url ? loaded : null;
  return {
    data: current?.data,
    error: current?.error,
    retry: () => {
      setLoaded(null);
      setAttempt((count) => count + 1);
    },
  };
}
