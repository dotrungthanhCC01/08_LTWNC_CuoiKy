"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type {
  AuthContextValue,
  AuthUser,
  EditableProfile,
  RegisterInput,
  UserRole,
} from "@/features/auth/types/auth.types";
import { AUTH_ERROR, authApi, type AuthTokens } from "@/features/auth/api/auth.api";
import { ApiError, SESSION_EXPIRED_EVENT, tokenStorage } from "@/lib/axios";
import { queryClient } from "@/lib/react-query";
import { writeRoleCookie } from "@/features/auth/lib/roleCookie";

/** Lưu user để hiển thị ngay khi tải lại trang; nguồn thật vẫn là GET /auth/me. */
const STORAGE_KEY = "smart_estate_auth";
/** Trang đăng nhập hiện thông báo "tài khoản đã bị khóa" khi có tham số này */
export const LOCKED_LOGIN_HREF = "/auth/login?locked=1";
/** Chu kỳ hỏi lại trạng thái tài khoản (bị admin khóa thì đẩy ra trong vòng ~30 giây) */
const STATUS_CHECK_MS = 30_000;

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    // Không có token (vd. phiên mock cũ) thì coi như chưa đăng nhập.
    if (!tokenStorage.getAccess()) return null;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? (JSON.parse(stored) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_KEY);
    // Vai trò cho proxy.ts chặn sớm ở server (xem features/auth/lib/roleCookie.ts)
    writeRoleCookie(user?.role ?? null);
  }, [user]);

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    // Xóa cache dữ liệu của người dùng cũ (vd. tài khoản ngân hàng) trước khi người khác đăng nhập
    queryClient.clear();
    setUser(null);
  }, []);

  /**
   * Bị admin khóa: BE đã thu hồi refresh token nhưng access token (15 phút) vẫn còn hạn → FE tự xóa phiên
   * và đưa về trang đăng nhập kèm thông báo.
   */
  const kickLocked = useCallback(() => {
    clearSession();
    window.location.replace(LOCKED_LOGIN_HREF);
  }, [clearSession]);

  /** Hỏi lại /auth/me (axios tự refresh nếu access token đã hết hạn) */
  const checkSession = useCallback(() => {
    if (!tokenStorage.getAccess()) return;
    authApi
      .me()
      .then((fresh) => {
        if (fresh.status === "LOCKED") return kickLocked();
        setUser(fresh);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.code === AUTH_ERROR.ACCOUNT_LOCKED) return kickLocked();
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) clearSession();
      });
  }, [clearSession, kickLocked]);

  // Khôi phục phiên khi tải trang
  useEffect(checkSession, [checkSession]);

  // Đang đăng nhập: kiểm tra định kỳ + khi quay lại tab
  const loggedIn = !!user;
  useEffect(() => {
    if (!loggedIn) return;
    const timer = window.setInterval(checkSession, STATUS_CHECK_MS);
    const onVisible = () => document.visibilityState === "visible" && checkSession();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loggedIn, checkSession]);

  // Refresh token cũng hết hạn → đăng xuất
  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, clearSession);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, clearSession);
  }, [clearSession]);

  /** Lưu cặp token rồi lấy thông tin người dùng */
  const startSession = async (tokens: AuthTokens) => {
    tokenStorage.set(tokens.accessToken, tokens.refreshToken);
    queryClient.clear();
    try {
      const me = await authApi.me();
      setUser(me);
      return me;
    } catch (err) {
      tokenStorage.clear();
      throw err;
    }
  };

  const login = async (email: string, password: string) => startSession(await authApi.login(email, password));

  const register = async (input: RegisterInput) => {
    await authApi.register(input);
  };

  const verifyOtp = async (email: string, otp: string) => startSession(await authApi.verifyOtp(email, otp));

  const loginWithGoogle = async (idToken: string, role?: Exclude<UserRole, "admin">) =>
    startSession(await authApi.google(idToken, role));

  const logout = () => {
    const refreshToken = tokenStorage.getRefresh();
    if (refreshToken) authApi.logout(refreshToken).catch(() => {});
    clearSession();
  };

  const updateProfile = async (data: Partial<EditableProfile>) => {
    if (!user) return;
    const body: { fullName?: string; phone?: string | null } = {};
    if (data.name !== undefined && data.name !== user.name) body.fullName = data.name;
    if (data.phone !== undefined && (data.phone || undefined) !== user.phone) body.phone = data.phone || null;
    const fresh = Object.keys(body).length ? await authApi.updateMe(body) : null;
    setUser((prev) =>
      prev ? { ...prev, ...fresh } : prev,
    );
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, login, register, verifyOtp, loginWithGoogle, logout, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
};
