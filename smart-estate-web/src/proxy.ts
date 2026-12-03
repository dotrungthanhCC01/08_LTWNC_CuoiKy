import { NextResponse, type NextRequest } from "next/server";
import { ROLE_COOKIE } from "@/features/auth/lib/roleCookie";
import { can, isUserRole, requiredActionFor, ROLE_HOME } from "@/lib/permissions";

/**
 * Lớp bảo vệ 1 (Next.js 16: `proxy` thay cho `middleware`): chạy ở server TRƯỚC khi render khu /admin, /landlord.
 *  - Chưa đăng nhập → /auth/login?next=<trang đang mở>
 *  - Sai vai trò    → trang chủ của vai trò đó
 * Lớp 2: ProtectedRoute / withRole ở layout (client). Lớp 3: BE kiểm tra JWT + @Roles ở từng API.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const action = requiredActionFor(pathname);
  if (!action) return NextResponse.next();

  const raw = request.cookies.get(ROLE_COOKIE)?.value;
  const role = isUserRole(raw) ? raw : null;

  if (!role) {
    const login = new URL("/auth/login", request.url);
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  if (!can(role, action)) {
    return NextResponse.redirect(new URL(ROLE_HOME[role], request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/landlord/:path*"],
};
