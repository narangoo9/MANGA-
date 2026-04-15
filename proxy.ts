import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/jwt";

const TOKEN_COOKIE = "token";

const PUBLIC_API_ROUTES = [
  "/api/auth/register",
  "/api/auth/login",
  "/api/stripe/webhook",
];

const AUTH_PAGES = [
  "/auth/login",
  "/auth/register",
];

const PROTECTED_PAGE_PREFIXES = [
  "/admin",
  "/manga",
  "/subscription",
];

function getTokenFromRequest(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.substring(7);
  }

  return request.cookies.get(TOKEN_COOKIE)?.value ?? null;
}

function clearTokenCookie(response: NextResponse) {
  response.cookies.set(TOKEN_COOKIE, "", {
    path: "/",
    maxAge: 0,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = getTokenFromRequest(request);

  if (pathname.startsWith("/api")) {
    if (PUBLIC_API_ROUTES.some((route) => pathname.startsWith(route))) {
      return NextResponse.next();
    }

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    try {
      verifyToken(token);
      return NextResponse.next();
    } catch {
      return clearTokenCookie(
        NextResponse.json(
          { success: false, message: "Unauthorized - Invalid or expired token" },
          { status: 401 }
        )
      );
    }
  }

  if (AUTH_PAGES.some((route) => pathname.startsWith(route))) {
    if (!token) {
      return NextResponse.next();
    }

    try {
      verifyToken(token);
      return NextResponse.redirect(new URL("/manga", request.url));
    } catch {
      return clearTokenCookie(NextResponse.next());
    }
  }

  if (PROTECTED_PAGE_PREFIXES.some((route) => pathname.startsWith(route))) {
    if (!token) {
      return NextResponse.redirect(new URL("/auth/login", request.url));
    }

    try {
      verifyToken(token);
      return NextResponse.next();
    } catch {
      return clearTokenCookie(
        NextResponse.redirect(new URL("/auth/login", request.url))
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/:path*",
    "/admin/:path*",
    "/auth/:path*",
    "/manga/:path*",
    "/subscription/:path*",
  ],
};
