import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AuthTokens, AuthUser } from '../types/auth.types';

interface AuthState {
  user: AuthUser | null;
  tokens: AuthTokens | null;
  isBooting: boolean;
  hasSeenOnboarding: boolean;

  finishBooting: () => void;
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

export const waitForAuthHydration = () =>
  new Promise<void>(resolve => {
    if (useAuthStore.persist.hasHydrated()) return resolve();
    const unsubscribe = useAuthStore.persist.onFinishHydration(() => {
      unsubscribe();
      resolve();
    });
  });
