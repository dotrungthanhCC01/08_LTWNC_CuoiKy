export type UserRole = 'TENANT' | 'LANDLORD';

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

export type AuthUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  tokenType?: 'Bearer';
  expiresIn?: number;
};

export type RegisterInput = {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
};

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
  ROLE_REQUIRED: 'IDENTITY_ROLE_REQUIRED',
  GOOGLE_TOKEN_INVALID: 'IDENTITY_GOOGLE_TOKEN_INVALID',
} as const;
