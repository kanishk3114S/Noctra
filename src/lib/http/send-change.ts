import { SIGNED_OUT, UNREACHABLE } from "./messages";

export type ChangeResult = { ok: true; id?: string } | { ok: false; message: string; field?: string };

/** Sends one change to our own API and turns every outcome into something to show. A picture goes as it is, everything else as JSON. */
export async function sendChange(method: "POST" | "PUT" | "PATCH" | "DELETE", url: string, body?: unknown): Promise<ChangeResult> {
  const isFile = body instanceof Blob;
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": isFile ? body.type : "application/json" },
      body: isFile || body === undefined ? body : JSON.stringify(body),
    });
    if (response.status === 201) {
      const { id }: { id?: string } = await response.json();
      return { ok: true, id };
    }
    if (response.ok) return { ok: true };
    if (response.status === 401) return { ok: false, message: SIGNED_OUT };
    const { message, field }: { message?: string; field?: string } = await response.json();
    return { ok: false, message: message ?? UNREACHABLE, field };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}
