/**
 * Session cookies can travel with requests from other sites, so a change is only
 * accepted from our own pages. Browsers always send Origin with these methods.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  // Each proxy adds the host it saw, so the first one is the address in the browser.
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
  const host = forwarded || request.headers.get("host");
  if (!origin || !host || !URL.canParse(origin)) return false;
  return new URL(origin).host === host;
}
