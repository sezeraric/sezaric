import { NextResponse, type NextRequest } from "next/server";
import { locales, matchLocale } from "@/i18n/config";
import { SESSION_COOKIE, verifySession } from "@/lib/biz/session";

/** Pages under /biz anyone may load: the login screen and its API. */
const BIZ_PUBLIC = ["/biz/giris", "/biz/api/login", "/biz/icon", "/biz/apple-icon"];

/**
 * Sends a visitor with no locale in the path to the one their browser asked
 * for. Every page lives under /tr or /en so that each language has its own URL
 * — search engines and anyone sharing a link need that, and swapping content
 * behind a single URL gives neither.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // /biz is private and has no locale. Without a valid session, pages go to
  // the login screen and API calls get a 401. Every route checks again itself.
  if (pathname === "/biz" || pathname.startsWith("/biz/")) {
    if (BIZ_PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
      return NextResponse.next();
    }
    const uid = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
    if (uid) return NextResponse.next();
    if (pathname.startsWith("/biz/api/")) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/biz/giris";
    url.search = "";
    return NextResponse.redirect(url);
  }

  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (hasLocale) return NextResponse.next();

  const locale = matchLocale(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except Next internals, files with an extension, and /ourated —
  // another app's zone (see next.config.ts), which has no locale prefix.
  matcher: ["/((?!_next|ourated(?:/|$)|.*\\..*).*)"],
};
