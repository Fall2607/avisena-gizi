import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "avisena_gizi_session";

/** Proteksi ringan: arahkan ke /login bila cookie sesi tidak ada. */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession =
    request.cookies.has(SESSION_COOKIE) ||
    request.cookies.has("gizi_token") ||
    request.cookies.has("gizi_user");

  if (pathname === "/login") {
    return hasSession ? NextResponse.redirect(new URL("/dashboard", request.url)) : NextResponse.next();
  }

  if (!hasSession) {
    const url = new URL("/login", request.url);
    if (pathname !== "/") url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|logo-.*\\.png).*)"],
};

