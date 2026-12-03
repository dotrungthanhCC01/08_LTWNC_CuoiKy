import type { UserRole } from "@/features/auth/types/auth.types";
import { isOneOf } from "@/types/common";

/**
 * Ma trận phân quyền (RBAC) phía FE — một bảng duy nhất, mọi lớp cùng đọc:
 *  - proxy.ts (middleware): chặn sớm khu /admin, /landlord theo vai trò.
 *  - ProtectedRoute / withRole: chặn lại ở layout phía client.
 *  - BE (JwtGuard + RolesGuard + @Roles trên từng endpoint) kiểm tra lại ở tầng xử lý dữ liệu.
 * Ẩn nút trên giao diện chỉ để tiện dùng, không phải lớp bảo mật.
 */
export type Role = UserRole | "guest";

export const USER_ROLES = ["user", "landlord", "admin"] as const satisfies readonly UserRole[];

export type Action =
  | "listing:read"
  | "favorite:manage"
  | "viewing:book"
  | "deposit:create"
  | "maintenance:request"
  | "chat:use"
  | "listing:write"
  | "viewing:manage"
  | "deposit:withdraw"
  | "maintenance:resolve"
  | "listing:approve"
  | "user:manage"
  | "deposit:payout"
  | "area:user"
  | "area:landlord"
  | "area:admin";

const GUEST: readonly Action[] = ["listing:read"];
const MEMBER: readonly Action[] = [...GUEST, "chat:use"];

export const PERMISSIONS: Record<Role, readonly Action[]> = {
  guest: GUEST,
  user: [...MEMBER, "favorite:manage", "viewing:book", "deposit:create", "maintenance:request", "area:user"],
  landlord: [...MEMBER, "listing:write", "viewing:manage", "deposit:withdraw", "maintenance:resolve", "area:landlord"],
  admin: [...MEMBER, "listing:approve", "user:manage", "deposit:payout", "maintenance:resolve", "area:admin"],
};

export const can = (role: Role, action: Action): boolean => PERMISSIONS[role].includes(action);

/** Trang chủ của từng vai trò (vào nhầm khu thì chuyển về đây) */
export const ROLE_HOME: Record<UserRole, string> = {
  user: "/home",
  landlord: "/landlord",
  admin: "/admin",
};

/** Khu vực riêng theo vai trò: tiền tố URL → quyền cần có */
const AREA_RULES: readonly { prefix: string; action: Action }[] = [
  { prefix: "/admin", action: "area:admin" },
  { prefix: "/landlord", action: "area:landlord" },
];

/** Quyền cần có để vào một đường dẫn; `null` = trang không thuộc khu riêng */
export const requiredActionFor = (pathname: string): Action | null =>
  AREA_RULES.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`))?.action ?? null;

export const isUserRole = (value: unknown): value is UserRole => isOneOf(USER_ROLES, value);
