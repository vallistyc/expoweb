import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_SESSION_COOKIE, verifyAdminTokenEdge } from "./app/lib/admin-token-edge";

// Gerbang terpusat untuk area admin (pengganti middleware.ts; Next 16 memakai konvensi
// proxy.ts). Ini LAPISAN PERTAMA (defense-in-depth): guard per-route
// (isAdminAuthenticated + same-origin) TETAP ada dan tetap jalan.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Titik masuk publik: halaman login + endpoint login/logout.
  if (pathname === "/admin/login") {
    const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    // Admin yang sudah login tidak perlu melihat halaman login.
    if (await verifyAdminTokenEdge(token)) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.next();
  }
  if (pathname === "/api/admin/login" || pathname === "/api/admin/logout") {
    return NextResponse.next();
  }

  // Semua sisanya di bawah /admin dan /api/admin wajib punya sesi valid.
  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const isAuthenticated = await verifyAdminTokenEdge(token);
  if (isAuthenticated) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/admin/login";
  loginUrl.search = "";
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
