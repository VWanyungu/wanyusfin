import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, readSession } from "@/lib/session";

const PUBLIC = new Set(["/", "/signup", "/verify", "/login"]);

/** Everything except the sign-up / login screens needs a session. /pin needs only a verified phone. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.has(pathname)) return NextResponse.next();
  const session = readSession(req.cookies.get(COOKIE)?.value);
  if (session?.stage === "full" || (session && pathname === "/pin")) return NextResponse.next();
  return NextResponse.redirect(new URL(session ? "/pin" : "/login", req.url));
}

export const config = { matcher: ["/((?!api|_next|svg|favicon.ico|.*\\..*).*)"] };
