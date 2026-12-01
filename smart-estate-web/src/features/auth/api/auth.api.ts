import { api } from "@/lib/axios";
import type { AccountStatus, AuthUser, RegisterInput, UserRole } from "@/features/auth/types/auth.types";

// ─── Kiểu dữ liệu của identity-service ───────────────────────────────────────
export type BackendRole = "TENANT" | "LANDLORD" | "ADMIN";

export interface BackendUser {
  id: string;
  email: string;
  fullName: string;
  role: BackendRole;
  status: AccountStatus;
  /** null khi chưa khai */
  phone: string | null;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number;
}

/** Mã lỗi identity mà giao diện cần xử lý riêng */
export const AUTH_ERROR = {
  EMAIL_NOT_VERIFIED: "IDENTITY_EMAIL_NOT_VERIFIED",
  ACCOUNT_LOCKED: "IDENTITY_ACCOUNT_LOCKED",
  OTP_INVALID: "IDENTITY_OTP_INVALID",
  OTP_RESEND_TOO_SOON: "IDENTITY_OTP_RESEND_TOO_SOON",
  RESET_TOKEN_INVALID: "IDENTITY_RESET_TOKEN_INVALID",
  ROLE_REQUIRED: "IDENTITY_ROLE_REQUIRED",
  GOOGLE_TOKEN_INVALID: "IDENTITY_GOOGLE_TOKEN_INVALID",
} as const;

/** Khớp BE: mật khẩu 8–128 ký tự, số di động 10 số bắt đầu bằng 0, OTP 6 số */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const PHONE_RE = /^0\d{9}$/;
export const OTP_RE = /^\d{6}$/;
/** OTP_RESEND_COOLDOWN_SECONDS mặc định của BE */
export const OTP_RESEND_COOLDOWN = 60;

// ─── Đổi vai trò backend ↔ web ───────────────────────────────────────────────
const ROLE_FROM_BACKEND: Record<BackendRole, UserRole> = {
  TENANT: "user",
  LANDLORD: "landlord",
  ADMIN: "admin",
};

export const ROLE_TO_BACKEND: Record<UserRole, BackendRole> = {
  user: "TENANT",
  landlord: "LANDLORD",
  admin: "ADMIN",
};

export const toAuthUser = (u: BackendUser): AuthUser => ({
  id: u.id,
  name: u.fullName,
  email: u.email,
  role: ROLE_FROM_BACKEND[u.role],
  status: u.status,
  phone: u.phone ?? undefined,
  createdAt: u.createdAt,
});

// ─── Gọi API (/api/v1/auth/*, /api/v1/users/me) ─────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthTokens>("/auth/login", { email, password }).then((r) => r.data),

  /** 201: tài khoản PENDING_VERIFICATION, BE gửi OTP về email */
  register: ({ phone, ...input }: RegisterInput) =>
    api
      .post<BackendUser>("/auth/register", {
        ...input,
        ...(phone ? { phone } : {}),
        role: ROLE_TO_BACKEND[input.role],
      })
      .then((r) => toAuthUser(r.data)),

  /** Đúng OTP → tài khoản ACTIVE, trả cặp token */
  verifyOtp: (email: string, otp: string) =>
    api.post<AuthTokens>("/auth/verify-otp", { email, otp }).then((r) => r.data),

  /** 202; gửi lại trong thời gian chờ → 429 IDENTITY_OTP_RESEND_TOO_SOON */
  resendOtp: (email: string) => api.post<void>("/auth/resend-otp", { email }),

  /** Luôn 202 (không tiết lộ email có tài khoản hay không) */
  forgotPassword: (email: string) => api.post<void>("/auth/forgot-password", { email }),

  /** 204, thu hồi mọi phiên đăng nhập */
  resetPassword: (token: string, newPassword: string) =>
    api.post<void>("/auth/reset-password", { token, newPassword }),

  /** Lần đầu đăng nhập Google phải kèm role, thiếu → 400 IDENTITY_ROLE_REQUIRED */
  google: (idToken: string, role?: Exclude<UserRole, "admin">) =>
    api
      .post<AuthTokens>("/auth/google", { idToken, ...(role ? { role: ROLE_TO_BACKEND[role] } : {}) })
      .then((r) => r.data),

  me: () => api.get<BackendUser>("/auth/me").then((r) => toAuthUser(r.data)),

  /** Sửa hồ sơ: fullName, phone (null để xóa số) */
  updateMe: (input: { fullName?: string; phone?: string | null }) =>
    api.patch<BackendUser>("/users/me", input).then((r) => toAuthUser(r.data)),

  logout: (refreshToken: string) => api.post<void>("/auth/logout", { refreshToken }),
};
