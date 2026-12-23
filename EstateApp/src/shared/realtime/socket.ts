import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../config/config';
import { apiRequest } from '../api/apiClient';
import { useAuthStore } from '../../features/auth/store/useAuthStore';

const ORIGIN = API_BASE_URL.match(/^https?:\/\/[^/]+/)?.[0] ?? API_BASE_URL;

const RETRY_AUTH_MS = 60_000;

let socket: Socket | null = null;
let lastAuthRetry = 0;

export const getSocket = (): Socket => {
  if (socket) return socket;

  socket = io(ORIGIN, {
    path: '/ws',
    transports: ['websocket'],
    autoConnect: false,
    reconnectionDelayMax: 10_000,
    auth: cb => cb({ token: useAuthStore.getState().tokens?.accessToken ?? '' }),
  });

  socket.on('connect_error', (err: Error & { data?: { code?: string } }) => {
    const code = err.data?.code ?? '';
    if (!code.startsWith('AUTH_')) return;
    const now = Date.now();
    if (now - lastAuthRetry < RETRY_AUTH_MS) return;
    lastAuthRetry = now;
    apiRequest('/auth/me')
      .then(() => socket?.connect())
      .catch(() => undefined);
  });

  return socket;
};

export const disconnectSocket = () => {
  socket?.removeAllListeners();
  socket?.disconnect();
  socket = null;
  lastAuthRetry = 0;
};
