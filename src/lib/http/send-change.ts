import { SIGNED_OUT, UNREACHABLE } from "./messages";

export type ChangeResult = { ok: true } | { ok: false; message: string; field?: string };

/** Sends one change to our own API and turns every outcome into something to show. */
export async function sendChange(method: "POST" | "PUT" | "PATCH" | "DELETE", url: string, body?: unknown): Promise<ChangeResult> {
  try {
    const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    if (response.ok) return { ok: true };
    if (response.status === 401) return { ok: false, message: SIGNED_OUT };
    const { message, field }: { message?: string; field?: string } = await response.json();
    return { ok: false, message: message ?? UNREACHABLE, field };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}
