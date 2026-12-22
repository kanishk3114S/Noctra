import { type NextRequest, NextResponse } from "next/server";

import { getAuth, isAuthConfigured } from "@/lib/auth/server";
import { SIGNED_OUT } from "@/lib/http/messages";

const LOGIN_URL = "/login";
/** Everything else needs a session, so a new route is protected by default. "/" matches only the home page. */
const PUBLIC_ROUTES = ["/", LOGIN_URL, "/signup", "/forgot-password", "/reset-password", "/account-deleted", "/robots.txt", "/sitemap.xml"];

export default async function proxy(request: NextRequest) {
  if (isAuthConfigured()) {
    const response = await getAuth().middleware({ loginUrl: LOGIN_URL, publicRoutes: PUBLIC_ROUTES })(request);
    return isApi(request) && response.headers.has("location") ? signedOut() : response;
  }
  // Without auth configuration nobody can be verified, so stay closed.
  if (PUBLIC_ROUTES.includes(request.nextUrl.pathname)) return NextResponse.next();
  return isApi(request) ? signedOut() : NextResponse.redirect(new URL(LOGIN_URL, request.url));
}

const isApi = (request: NextRequest) => request.nextUrl.pathname.startsWith("/api/");

/** An API caller needs an answer it can read, not the login page. */
const signedOut = () => NextResponse.json({ message: SIGNED_OUT }, { status: 401 });

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|favicon.ico).*)"],
};
