import { ApiError } from '../../../shared/api/apiClient';
import { SPLASH_MIN_DURATION } from '../../../shared/config/config';
import { authApi } from '../api/auth.api';
import { useAuthStore, waitForAuthHydration } from '../store/useAuthStore';
import { AuthTokens } from '../types/auth.types';

// Các bước "phiên đăng nhập" dùng chung cho Login / VerifyOtp / Profile / RootNavigator.

const wait = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

// Có token (sau login / verify-otp) → lấy thông tin user → vào app theo role
export const startSession = async (tokens: AuthTokens) => {
  const store = useAuthStore.getState();
  // Gắn token trước để GET /auth/me gửi kèm Authorization
  store.setTokens(tokens);
  try {
    const user = await authApi.me();
    store.signIn(user, tokens);
    return user;
  } catch (error) {
    store.signOut();
    throw error;
  }
};

// Đăng xuất: báo BE thu hồi refreshToken (lỗi cũng bỏ qua), rồi xoá phiên trên máy
export const endSession = async () => {
  const refreshToken = useAuthStore.getState().tokens?.refreshToken;
  if (refreshToken) {
    await authApi.logout(refreshToken).catch(() => undefined);
  }
  useAuthStore.getState().signOut();
};

// Mở app: đọc phiên đã lưu, kiểm tra lại với BE, giữ Splash tối thiểu SPLASH_MIN_DURATION
export const restoreSession = async () => {
  await Promise.all([
    wait(SPLASH_MIN_DURATION),
    (async () => {
      await waitForAuthHydration();
      const { tokens, setUser, signOut } = useAuthStore.getState();
      if (!tokens) return;
      try {
        // accessToken hết hạn thì apiClient tự refresh; refresh hỏng → signOut
        setUser(await authApi.me());
      } catch (error) {
        // Mất mạng / BE chưa chạy → giữ phiên cũ, chỉ đăng xuất khi BE từ chối
        if (!(error instanceof ApiError) || error.status !== 0) signOut();
      }
    })(),
  ]);
  useAuthStore.getState().finishBooting();
};
