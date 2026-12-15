import { apiRequest } from '../../../shared/api/apiClient';
import {
  AuthTokens,
  AuthUser,
  BackendUser,
  RegisterInput,
} from '../types/auth.types';

// Lỗi riêng: tài khoản quản trị đăng nhập vào app
export class AdminNotSupportedError extends Error {
  constructor() {
    super('Tài khoản quản trị chỉ dùng trên trang web.');
  }
}

// Đổi user của BE → user của app. Gặp ADMIN thì báo lỗi (app chỉ có 2 role).
export const toAuthUser = (u: BackendUser): AuthUser => {
  if (u.role === 'ADMIN') throw new AdminNotSupportedError();
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    phone: u.phone ?? undefined,
  };
};

// ─── Gọi API identity (/api/v1/auth/*) ───────────────────────────────────────
// `auth: false`: API công khai — không gắn token và KHÔNG tự refresh khi lỗi 401
// (đăng nhập sai mật khẩu cũng trả 401, không được hiểu nhầm là hết phiên).
export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<AuthTokens>('/auth/login', {
      method: 'POST',
      body: { email: email.trim(), password },
      auth: false,
    }),

  // 201: tài khoản PENDING_VERIFICATION, BE gửi OTP 6 số về email
  register: ({ phone, ...input }: RegisterInput) =>
    apiRequest<BackendUser>('/auth/register', {
      method: 'POST',
      body: {
        ...input,
        email: input.email.trim(),
        fullName: input.fullName.trim(),
        ...(phone ? { phone } : {}),
      },
      auth: false,
    }),

  // Đúng OTP → tài khoản ACTIVE, trả luôn cặp token (đăng nhập luôn)
  verifyOtp: (email: string, otp: string) =>
    apiRequest<AuthTokens>('/auth/verify-otp', {
      method: 'POST',
      body: { email: email.trim(), otp },
      auth: false,
    }),

  // 202. Gửi lại trong 60 giây → 429 IDENTITY_OTP_RESEND_TOO_SOON
  resendOtp: (email: string) =>
    apiRequest<void>('/auth/resend-otp', {
      method: 'POST',
      body: { email: email.trim() },
      auth: false,
    }),

  // Luôn 202 (không tiết lộ email có tài khoản hay không). BE gửi link có ?token=... về email
  forgotPassword: (email: string) =>
    apiRequest<void>('/auth/forgot-password', {
      method: 'POST',
      body: { email: email.trim() },
      auth: false,
    }),

  // 204, đổi mật khẩu + thu hồi mọi phiên đăng nhập
  resetPassword: (token: string, newPassword: string) =>
    apiRequest<void>('/auth/reset-password', {
      method: 'POST',
      body: { token, newPassword },
      auth: false,
    }),

  refresh: (refreshToken: string) =>
    apiRequest<AuthTokens>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
    }),

  logout: (refreshToken: string) =>
    apiRequest<void>('/auth/logout', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
    }),

  me: () => apiRequest<BackendUser>('/auth/me').then(toAuthUser),
};
