import { SIGNED_OUT, UNREACHABLE } from "@/lib/http/messages";

import type { SleepValues } from "./sleep-values";

export type ChangeResult = { ok: true } | { ok: false; message: string; field?: string };

type Change = { method: "POST"; values: SleepValues } | { method: "PATCH"; id: string; values: SleepValues } | { method: "DELETE"; id: string };

/** Sends one change to the sleep API and turns every outcome into something to show. */
export async function sendChange(change: Change): Promise<ChangeResult> {
  const url = change.method === "POST" ? "/api/sleep-sessions" : `/api/sleep-sessions/${change.id}`;
  try {
    const response = await fetch(url, {
      method: change.method,
      headers: { "Content-Type": "application/json" },
      body: change.method === "DELETE" ? undefined : JSON.stringify(change.values),
    });
    if (response.ok) return { ok: true };
    if (response.status === 401) return { ok: false, message: SIGNED_OUT };
    const { message, field }: { message?: string; field?: string } = await response.json();
    return { ok: false, message: message ?? UNREACHABLE, field };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}
