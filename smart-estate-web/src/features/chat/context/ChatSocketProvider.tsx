"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/context/AuthContext";
import { authApi } from "@/features/auth/api/auth.api";
import { addMessageToCache, applyPresence, applyRead, bumpUnread, chatKeys } from "@/features/chat/api/chat.api";
import type { ChatMessage, PresenceEvent, ReadEvent, TypingEvent } from "@/features/chat/types/chat.types";
import { disconnectSocket, getSocket } from "@/lib/socket";

/** conversationId → (userId → hết hạn lúc nào, ms) */
type TypingState = Record<string, Record<string, number>>;

interface ChatSocketValue {
  connected: boolean;
  /** Người KHÁC đang nhập trong hội thoại (userId) */
  typingIn: (conversationId: string) => string[];
  /** Báo BE mình đang/ngừng nhập (BE chuyển cho người còn lại, RE.CHAT v1.2) */
  sendTyping: (conversationId: string, isTyping: boolean) => void;
}

const ChatSocketContext = createContext<ChatSocketValue>({
  connected: false,
  typingIn: () => [],
  sendTyping: () => undefined,
});

/** "Đang nhập" qua socket (RE.CHAT v1.3: client gửi `typing`, BE chỉ chuyển tiếp). Tắt thì web thôi gửi và thôi nghe. */
const TYPING_ENABLED = true;

/** Thử làm mới token khi socket bị từ chối, tối đa 1 lần / phút (tránh vòng lặp khi phiên đã hết hẳn). */
const RETRY_AUTH_MS = 60_000;
/**
 * Lưới an toàn phía nhận: không nhận thêm tín hiệu sau ngần này thì tự tắt "đang nhập"
 * (phòng khi tín hiệu dừng bị mất, vd. bên kia rớt mạng). Bình thường bên gõ tự báo dừng sau 3 giây.
 */
const TYPING_EXPIRE_MS = 5_000;

/**
 * Giữ MỘT kết nối Socket.IO khi người dùng đã đăng nhập (mọi vai trò), ngắt khi đăng xuất.
 * - `message`: ghép tin vào cache React Query (khung chat và danh sách hội thoại tự cập nhật); tắt "đang nhập"
 *   của người gửi.
 * - `typing`: lưu ai đang nhập ở hội thoại nào.
 * - `read`: ghi mốc đã đọc (hiện "Đã xem"); `presence`: chấm online của người cùng hội thoại (RE.CHAT v1.3).
 * - Tin của người khác: tăng số tin chưa đọc của hội thoại.
 * - Nối lại sau khi rớt: làm mới mọi dữ liệu chat để tải bù tin đã lỡ (BE không gửi lại tin qua socket).
 * - Bị từ chối vì token hết hạn: gọi /auth/me để axios tự làm mới token rồi nối lại.
 */
export const ChatSocketProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [connected, setConnected] = useState(false);
  const [typing, setTyping] = useState<TypingState>({});
  const lastAuthRetry = useRef(0);
  const userId = user?.id;

  const clearTyping = useCallback((conversationId: string, who: string) => {
    setTyping((prev) => {
      if (!prev[conversationId]?.[who]) return prev;
      const rest = { ...prev[conversationId] };
      delete rest[who];
      return { ...prev, [conversationId]: rest };
    });
  }, []);

  useEffect(() => {
    if (!userId) return;
    const socket = getSocket();
    let everConnected = false;

    const onConnect = () => {
      setConnected(true);
      if (everConnected) void qc.invalidateQueries({ queryKey: chatKeys.all });
      everConnected = true;
    };
    const onDisconnect = () => {
      setConnected(false);
      setTyping({});
    };
    const onMessage = (msg: ChatMessage) => {
      addMessageToCache(qc, msg);
      if (msg.senderId !== userId) bumpUnread(qc, msg.conversationId);
      clearTyping(msg.conversationId, msg.senderId);
    };
    const onTyping = (e: TypingEvent) => {
      if (e.userId === userId) return;
      if (!e.isTyping) return clearTyping(e.conversationId, e.userId);
      setTyping((prev) => ({
        ...prev,
        [e.conversationId]: { ...prev[e.conversationId], [e.userId]: Date.now() + TYPING_EXPIRE_MS },
      }));
    };
    const onRead = (e: ReadEvent) => applyRead(qc, e, userId);
    const onPresence = (e: PresenceEvent) => applyPresence(qc, e);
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
    if (TYPING_ENABLED) socket.on("typing", onTyping);
    socket.on("read", onRead);
    socket.on("presence", onPresence);
    socket.connect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("message", onMessage);
      socket.off("typing", onTyping);
      socket.off("read", onRead);
      socket.off("presence", onPresence);
      disconnectSocket();
      setConnected(false);
      setTyping({});
    };
  }, [userId, qc, clearTyping]);

  // Dọn các mục quá hạn mỗi giây (chỉ chạy khi có người đang nhập)
  const anyTyping = Object.values(typing).some((m) => Object.keys(m).length > 0);
  useEffect(() => {
    if (!anyTyping) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setTyping((prev) => {
        const next: TypingState = {};
        let removed = 0;
        for (const [cid, users] of Object.entries(prev)) {
          const alive = Object.entries(users).filter(([, exp]) => exp > now);
          removed += Object.keys(users).length - alive.length;
          next[cid] = Object.fromEntries(alive);
        }
        return removed > 0 ? next : prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [anyTyping]);

  const typingIn = useCallback((conversationId: string) => Object.keys(typing[conversationId] ?? {}), [typing]);
  const sendTyping = useCallback((conversationId: string, isTyping: boolean) => {
    if (!TYPING_ENABLED) return;
    const socket = getSocket();
    if (socket.connected) socket.emit("typing", { conversationId, isTyping });
  }, []);

  return (
    <ChatSocketContext.Provider value={{ connected, typingIn, sendTyping }}>{children}</ChatSocketContext.Provider>
  );
};

export const useChatSocket = () => useContext(ChatSocketContext);

/** Bên gõ: báo "đang nhập" khi gõ, nhắc lại mỗi 2 giây, tự báo dừng sau 3 giây không gõ (dù ô nhập vẫn còn chữ). */
const TYPING_HEARTBEAT_MS = 2_000;
const TYPING_IDLE_MS = 3_000;

export const useTypingSender = (conversationId: string) => {
  const { sendTyping } = useChatSocket();
  const state = useRef<{ typing: boolean; lastSent: number; idle?: ReturnType<typeof setTimeout> }>({
    typing: false,
    lastSent: 0,
  });

  const stop = useCallback(() => {
    const s = state.current;
    clearTimeout(s.idle);
    if (s.typing) sendTyping(conversationId, false);
    s.typing = false;
    s.lastSent = 0;
  }, [conversationId, sendTyping]);

  /** Gọi mỗi khi nội dung ô nhập đổi */
  const onInput = useCallback(
    (text: string) => {
      const s = state.current;
      clearTimeout(s.idle);
      if (!text.trim()) return stop();
      const now = Date.now();
      if (!s.typing || now - s.lastSent >= TYPING_HEARTBEAT_MS) {
        sendTyping(conversationId, true);
        s.typing = true;
        s.lastSent = now;
      }
      s.idle = setTimeout(stop, TYPING_IDLE_MS);
    },
    [conversationId, sendTyping, stop],
  );

  // Đổi hội thoại hoặc rời trang: báo dừng
  useEffect(() => stop, [stop]);

  return { onInput, stop };
};
