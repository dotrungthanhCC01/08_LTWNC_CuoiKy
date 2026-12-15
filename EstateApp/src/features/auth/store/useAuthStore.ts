import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AuthTokens, AuthUser } from '../types/auth.types';

// Trạng thái đăng nhập dùng để chia luồng ở RootNavigator.
// Store CHỈ giữ dữ liệu; gọi API đăng nhập/đăng xuất nằm ở features/auth/utils/session.ts
interface AuthState {
  user: AuthUser | null;
  // apiClient tự đọc accessToken để gắn vào header Authorization
  tokens: AuthTokens | null;
  // true khi app vừa mở → RootNavigator hiện Splash
  isBooting: boolean;
  // Đã xem màn giới thiệu chưa → lần sau mở thẳng màn Đăng nhập
  hasSeenOnboarding: boolean;

  finishBooting: () => void;
  // Gán user là RootNavigator tự đổi sang giao diện theo role, không cần navigate
  signIn: (user: AuthUser, tokens: AuthTokens) => void;
  setUser: (user: AuthUser) => void;
  setTokens: (tokens: AuthTokens) => void;
  signOut: () => void;
  finishOnboarding: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    set => ({
      user: null,
      tokens: null,
      isBooting: true,
      hasSeenOnboarding: false,

      finishBooting: () => set({ isBooting: false }),
      signIn: (user, tokens) => set({ user, tokens, hasSeenOnboarding: true }),
      setUser: user => set({ user }),
      setTokens: tokens => set({ tokens }),
      signOut: () => set({ user: null, tokens: null }),
      finishOnboarding: () => set({ hasSeenOnboarding: true }),
    }),
    {
      // Lưu phiên vào bộ nhớ máy → tắt app mở lại vẫn còn đăng nhập
      name: 'smartestate-auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({
        user: state.user,
        tokens: state.tokens,
        hasSeenOnboarding: state.hasSeenOnboarding,
      }),
    },
  ),
);

// Chờ đọc xong dữ liệu đã lưu (AsyncStorage đọc bất đồng bộ)
export const waitForAuthHydration = () =>
  new Promise<void>(resolve => {
    if (useAuthStore.persist.hasHydrated()) return resolve();
    const unsubscribe = useAuthStore.persist.onFinishHydration(() => {
      unsubscribe();
      resolve();
    });
  });
