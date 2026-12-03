import type { Dto } from "@/types/api";

// ─── Auth Role Types ─────────────────────────────────────────────────────────

export type UserRole = 'user' | 'landlord' | 'admin';

/** Trạng thái tài khoản ở identity-service (sinh từ OpenAPI) */
export type AccountStatus = Dto<"identity", "UserDto">["status"];

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status?: AccountStatus;
  /** true khi là Super Admin (được quản lý tài khoản quản trị viên) */
  isSuperAdmin?: boolean;
  avatar?: string;
  phone?: string;
  createdAt?: string; // ISO date – ngày tạo tài khoản
}

// Các trường người dùng được tự sửa ở trang Tài khoản
export type EditableProfile = Pick<AuthUser, "name" | "email" | "phone">;

export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  role: Exclude<UserRole, "admin">;
  /** Số di động VN 10 số, bắt đầu bằng 0 (không bắt buộc) */
  phone?: string;
}

export interface AuthContextValue extends AuthState {
  /** Đăng nhập qua API; vai trò do backend quyết định. Trả về user để điều hướng. */
  login: (email: string, password: string) => Promise<AuthUser>;
  /** Đăng ký. Tài khoản mới ở trạng thái chờ xác minh, backend gửi OTP về email (chưa đăng nhập). */
  register: (input: RegisterInput) => Promise<void>;
  /** Nhập OTP đúng → tài khoản ACTIVE và đăng nhập luôn. */
  verifyOtp: (email: string, otp: string) => Promise<AuthUser>;
  /** Đăng nhập bằng ID token Google; lần đầu cần `role`. */
  loginWithGoogle: (idToken: string, role?: Exclude<UserRole, "admin">) => Promise<AuthUser>;
  logout: () => void;
  /** Họ tên, số điện thoại lưu qua PATCH /users/me; khu vực chỉ lưu ở trình duyệt. Email không đổi được. */
  updateProfile: (data: Partial<EditableProfile>) => Promise<void>;
}
