import { create } from 'zustand';
import { AuthUser } from '../types/User.type';
import { SPLASH_MIN_DURATION } from '../constants/config';

// Trạng thái đăng nhập dùng cho việc chia luồng ở RootNavigator.
// Phần đăng nhập / lưu phiên thật: Hoàng – Module 2 làm tiếp ở đây.
interface AuthState {
  user: AuthUser | null;
  // true khi app vừa mở → RootNavigator hiện Splash
  isBooting: boolean;
  // Đã xem màn giới thiệu chưa → lần sau mở thẳng màn Đăng nhập
  hasSeenOnboarding: boolean;

  bootstrap: () => Promise<void>;
  signIn: (user: AuthUser) => void;
  signOut: () => void;
  finishOnboarding: () => void;
}

const wait = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

export const useAuthStore = create<AuthState>(set => ({
  user: null,
  isBooting: true,
  hasSeenOnboarding: false,

  bootstrap: async () => {
    await wait(SPLASH_MIN_DURATION);
    set({ isBooting: false });
  },

  // Gán user là RootNavigator tự đổi sang giao diện theo role, không cần navigate
  signIn: user => set({ user, hasSeenOnboarding: true }),

  signOut: () => set({ user: null }),

  finishOnboarding: () => set({ hasSeenOnboarding: true }),
}));
