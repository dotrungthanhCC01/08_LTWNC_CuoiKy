"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/context/AuthContext";
import { authApi } from "@/features/auth/api/auth.api";
import { addMessageToCache, chatKeys } from "@/features/chat/api/chat.api";
import type { ChatMessage } from "@/features/chat/types/chat.types";
import { disconnectSocket, getSocket } from "@/lib/socket";

const ChatSocketContext = createContext<{ connected: boolean }>({ connected: false });

/** Thử làm mới token khi socket bị từ chối, tối đa 1 lần / phút (tránh vòng lặp khi phiên đã hết hẳn). */
const RETRY_AUTH_MS = 60_000;

/**
 * Giữ MỘT kết nối Socket.IO khi người dùng đã đăng nhập (mọi vai trò), ngắt khi đăng xuất.
 * - `message`: ghép tin vào cache React Query (khung chat và danh sách hội thoại tự cập nhật).
 * - Nối lại sau khi rớt: làm mới mọi dữ liệu chat để tải bù tin đã lỡ (BE không gửi lại tin qua socket).
 * - Bị từ chối vì token hết hạn: gọi /auth/me để axios tự làm mới token rồi nối lại.
 */
export const ChatSocketProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [connected, setConnected] = useState(false);
  const lastAuthRetry = useRef(0);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    const socket = getSocket();
    let everConnected = false;

    const onConnect = () => {
      setConnected(true);
      if (everConnected) void qc.invalidateQueries({ queryKey: chatKeys.all });
      everConnected = true;
    };
    const onDisconnect = () => setConnected(false);
    const onMessage = (msg: ChatMessage) => addMessageToCache(qc, msg);
    const onConnectError = (err: Error) => {
      setConnected(false);
      if (err.message !== "UNAUTHORIZED") return; // lỗi mạng: Socket.IO tự thử lại
      const now = Date.now();
      if (now - lastAuthRetry.current < RETRY_AUTH_MS) return;
      lastAuthRetry.current = now;
      authApi
        .me()
        .then(() => socket.connect())
        .catch(() => undefined); // phiên hết hẳn: AuthContext tự đăng xuất
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("message", onMessage);
    socket.connect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("message", onMessage);
      disconnectSocket();
      setConnected(false);
    };
  }, [userId, qc]);

  return <ChatSocketContext.Provider value={{ connected }}>{children}</ChatSocketContext.Provider>;
};

export const useChatSocket = () => useContext(ChatSocketContext);
