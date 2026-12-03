import type { UserRole } from "@/features/auth/types/auth.types";

/**
 * Cookie chỉ chứa VAI TRÒ (không chứa token) để proxy.ts (chạy ở server, không đọc được localStorage)
 * chặn sớm khu /admin, /landlord. Đây là lớp kiểm tra thô: token thật vẫn nằm ở localStorage và BE
 * (JwtGuard + RolesGuard) mới là nơi quyết định quyền. Sửa tay cookie này chỉ vào được khung trang trống,
 * mọi API vẫn trả 401/403.
 */
export const ROLE_COOKIE = "se_role";

export const writeRoleCookie = (role: UserRole | null) => {
  if (typeof document === "undefined") return;
  document.cookie = role
    ? `${ROLE_COOKIE}=${role}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`
    : `${ROLE_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0`;
};
