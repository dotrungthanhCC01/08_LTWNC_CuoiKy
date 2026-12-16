import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../config/config';
import { apiRequest } from '../api/apiClient';
import { useAuthStore } from '../../features/auth/store/useAuthStore';

// MỘT kết nối Socket.IO cho cả app (service notification, đi qua gateway ở path /ws).
// Chat và thông báo cùng nghe trên kết nối này:
//   'notification' → thông báo mới
//   'message' / 'typing' / 'read' / 'presence' → chat
// Mở khi đăng nhập, đóng khi đăng xuất: xem navigation/useRealtime.ts

// http://10.0.2.2:8080/api/v1 → http://10.0.2.2:8080 (socket nối thẳng vào gốc gateway)
const ORIGIN = API_BASE_URL.match(/^https?:\/\/[^/]+/)?.[0] ?? API_BASE_URL;

// Bị từ chối vì token: làm mới token rồi nối lại, tối đa 1 lần / phút để tránh lặp vô hạn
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
    // Hàm: mỗi lần (nối lại) lấy accessToken mới nhất trong store
    auth: cb => cb({ token: useAuthStore.getState().tokens?.accessToken ?? '' }),
  });

  // BE từ chối lúc bắt tay (token hết hạn) thì Socket.IO KHÔNG tự thử lại:
  // gọi 1 API cần đăng nhập để apiClient tự refresh token, rồi nối lại
  socket.on('connect_error', (err: Error & { data?: { code?: string } }) => {
    const code = err.data?.code ?? '';
    if (!code.startsWith('AUTH_')) return; // lỗi mạng: Socket.IO tự thử lại
    const now = Date.now();
    if (now - lastAuthRetry < RETRY_AUTH_MS) return;
    lastAuthRetry = now;
    apiRequest('/auth/me')
      .then(() => socket?.connect())
      .catch(() => undefined); // refresh hỏng: apiClient đã tự đăng xuất
  });

  return socket;
};

export const disconnectSocket = () => {
  socket?.removeAllListeners();
  socket?.disconnect();
  socket = null;
  lastAuthRetry = 0;
};
