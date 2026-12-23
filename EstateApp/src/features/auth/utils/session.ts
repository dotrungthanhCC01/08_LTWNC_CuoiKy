import { ApiError } from '../../../shared/api/apiClient';
import { SPLASH_MIN_DURATION } from '../../../shared/config/config';
import { authApi } from '../api/auth.api';
import { useAuthStore, waitForAuthHydration } from '../store/useAuthStore';
import { AuthTokens } from '../types/auth.types';

const wait = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

export const startSession = async (tokens: AuthTokens) => {
  const store = useAuthStore.getState();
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

export const endSession = async () => {
  const refreshToken = useAuthStore.getState().tokens?.refreshToken;
  if (refreshToken) {
    await authApi.logout(refreshToken).catch(() => undefined);
  }
  useAuthStore.getState().signOut();
};

export const restoreSession = async () => {
  await Promise.all([
    wait(SPLASH_MIN_DURATION),
    (async () => {
      await waitForAuthHydration();
      const { tokens, setUser, signOut } = useAuthStore.getState();
      if (!tokens) return;
      try {
        setUser(await authApi.me());
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 0) signOut();
      }
    })(),
  ]);
  useAuthStore.getState().finishBooting();
};
