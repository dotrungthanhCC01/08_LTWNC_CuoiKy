import { ApiError, apiRequest } from '../../../shared/api/apiClient';
import {
  AuthTokens,
  AuthUser,
  BackendUser,
  RegisterInput,
  UserRole,
} from '../types/auth.types';

export class AdminNotSupportedError extends ApiError {
  constructor() {
    super('Tài khoản quản trị chỉ dùng trên trang web.', 403, 'ADMIN_NOT_SUPPORTED');
  }
}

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

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<AuthTokens>('/auth/login', {
      method: 'POST',
      body: { email: email.trim(), password },
      auth: false,
    }),

  google: (idToken: string, role?: UserRole) =>
    apiRequest<AuthTokens>('/auth/google', {
      method: 'POST',
      body: { idToken, ...(role ? { role } : {}) },
      auth: false,
    }),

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

  verifyOtp: (email: string, otp: string) =>
    apiRequest<AuthTokens>('/auth/verify-otp', {
      method: 'POST',
      body: { email: email.trim(), otp },
      auth: false,
    }),

  resendOtp: (email: string) =>
    apiRequest<void>('/auth/resend-otp', {
      method: 'POST',
      body: { email: email.trim() },
      auth: false,
    }),

  forgotPassword: (email: string) =>
    apiRequest<void>('/auth/forgot-password', {
      method: 'POST',
      body: { email: email.trim() },
      auth: false,
    }),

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
