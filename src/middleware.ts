import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session-token";
import { PRESENTATION_COOKIE, verifyPresentationToken } from "@/lib/auth/presentation";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/menu",
  "/voting",
  "/hasil",
  "/laporan",
  "/pengaturan",
  "/platform",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const isLogin = pathname === "/masuk";
  if (!isProtected && !isLogin) {
    return NextResponse.next();
  }

  const payload = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  const isLoggedIn = payload !== null;

  // Presentasi: cookie terpisah, hanya sebagai jalan masuk halaman terproteksi.
  const presentation = await verifyPresentationToken(
    request.cookies.get(PRESENTATION_COOKIE)?.value
  );
  const isPresentation = presentation !== null;

  if (isProtected && !(isLoggedIn || isPresentation)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/masuk";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isLogin && isLoggedIn) {
    const dashUrl = request.nextUrl.clone();
    dashUrl.pathname = "/dashboard";
    return NextResponse.redirect(dashUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
