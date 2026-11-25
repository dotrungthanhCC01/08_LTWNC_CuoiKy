import { io, type Socket } from "socket.io-client";
import { API_URL, tokenStorage } from "@/lib/axios";

/**
 * Một kết nối Socket.IO dùng chung toàn app, nối tới service notification qua API Gateway.
 *
 * - URL = gốc của API_URL (bỏ /api/v1), đường dẫn `/ws`.
 * - CHỈ transport "websocket": gateway chỉ chuyển tiếp nâng cấp WebSocket, không chuyển tiếp HTTP polling.
 * - Token đọc lại MỖI lần (nối lại): axios đổi access token khi hết hạn thì lần nối sau dùng token mới.
 * - Socket chỉ NHẬN tin (sự kiện `message`); gửi tin luôn qua REST.
 */
let socket: Socket | null = null;

const socketOrigin = () => new URL(API_URL).origin;

export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(socketOrigin(), {
      path: "/ws",
      transports: ["websocket"],
      autoConnect: false,
      auth: (cb) => cb({ token: tokenStorage.getAccess() ?? "" }),
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
    });
  }
  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
};
