import { NextResponse, type NextRequest } from "next/server";
import { TENANTS } from "./lib/tenant-registry";

export function middleware(request: NextRequest) {
  const mode = process.env.APP_MODE;
  const { pathname } = request.nextUrl;

  if (mode === "owner") {
    if (pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = "/owner";
      return NextResponse.redirect(url);
    }
    const isTenantPath = Object.keys(TENANTS).some(
      (slug) =>
        pathname === `/${slug}` ||
        pathname === `/${slug}/owner` ||
        pathname.startsWith(`/api/tenant/${slug}/`),
    );
    if (
      pathname !== "/owner" &&
      !pathname.startsWith("/api/owner") &&
      pathname !== "/api/store" &&
      !isTenantPath
    ) {
      return new NextResponse("Not found", { status: 404 });
    }
  }

  if (mode === "buyer") {
    if (pathname === "/owner" || pathname.startsWith("/api/owner")) {
      return new NextResponse("Not found", { status: 404 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg)$).*)"],
};
