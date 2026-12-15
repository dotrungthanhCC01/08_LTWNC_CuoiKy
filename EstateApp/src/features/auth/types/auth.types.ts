// Kiểu dữ liệu của feature auth — khớp DTO của identity-service (BE/.../identity/src/identity/dto).

// Vai trò dùng trong app. ADMIN chỉ dùng trên web nên app không nhận.
export type UserRole = 'TENANT' | 'LANDLORD';

// `data` của GET /auth/me (UserDto)
export type BackendUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole | 'ADMIN';
  status: 'PENDING_VERIFICATION' | 'ACTIVE' | 'LOCKED' | 'DELETED';
  phone: string | null;
  createdAt: string;
  isSuperAdmin?: boolean;
};

// User đang đăng nhập, lưu trong useAuthStore
export type AuthUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string;
};

// `data` của POST /auth/login, /auth/verify-otp, /auth/refresh (AuthTokensDto)
export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  tokenType?: 'Bearer';
  expiresIn?: number; // số giây accessToken còn sống (BE mặc định 900 = 15 phút)
};

// Body của POST /auth/register (RegisterDto)
export type RegisterInput = {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
};

// Mã lỗi identity mà giao diện cần xử lý riêng (BE/.../identity/errors/identity.errors.ts)
export const AUTH_ERROR = {
  INVALID_CREDENTIALS: 'IDENTITY_INVALID_CREDENTIALS',
  EMAIL_NOT_VERIFIED: 'IDENTITY_EMAIL_NOT_VERIFIED',
  ACCOUNT_LOCKED: 'IDENTITY_ACCOUNT_LOCKED',
  EMAIL_TAKEN: 'IDENTITY_EMAIL_TAKEN',
  PHONE_TAKEN: 'IDENTITY_PHONE_TAKEN',
  OTP_INVALID: 'IDENTITY_OTP_INVALID',
  OTP_RESEND_TOO_SOON: 'IDENTITY_OTP_RESEND_TOO_SOON',
  RESET_TOKEN_INVALID: 'IDENTITY_RESET_TOKEN_INVALID',
  INVALID_REFRESH_TOKEN: 'IDENTITY_INVALID_REFRESH_TOKEN',
} as const;
