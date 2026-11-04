import { NextResponse, type NextRequest } from "next/server";

const protectedPaths = [
  "/dashboard",
  "/phase-one-check",
  "/admin",
  "/operations",
  "/audit",
  "/assets",
  "/deployments",
  "/users",
  "/alerts",
  "/reports",
  "/backups",
  "/clients",
  "/my-work",
  "/notifications",
  "/personnel",
  "/providers",
  "/settings",
  "/workspace",
];

function hasSupabaseSessionCookie(request: NextRequest) {
  return request.cookies
    .getAll()
    .some(({ name }) => name.startsWith("sb-") && name.includes("auth-token"));
}

export function proxy(request: NextRequest) {
  const isProtected = protectedPaths.some((path) => request.nextUrl.pathname.startsWith(path));
  const hasSessionCookie =
    Boolean(request.cookies.get("hero_session")) || hasSupabaseSessionCookie(request);

  if (isProtected && !hasSessionCookie) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/phase-one-check/:path*",
    "/admin/:path*",
    "/operations/:path*",
    "/audit/:path*",
    "/assets/:path*",
    "/deployments/:path*",
    "/users/:path*",
    "/alerts/:path*",
    "/reports/:path*",
    "/backups/:path*",
    "/clients/:path*",
    "/my-work/:path*",
    "/notifications/:path*",
    "/personnel/:path*",
    "/providers/:path*",
    "/settings/:path*",
    "/workspace/:path*",
  ],
};
