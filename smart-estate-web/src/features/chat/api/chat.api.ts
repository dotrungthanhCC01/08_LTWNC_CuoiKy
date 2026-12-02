import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData, type QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { api, type ApiEnvelope } from "@/lib/axios";
import type {
  ChatMessage,
  Conversation,
  OpenConversationInput,
  PresenceEvent,
  ReadEvent,
} from "@/features/chat/types/chat.types";

/**
 * Chat qua API Gateway: /api/v1/conversations (service notification).
 * Đọc bằng React Query; tin mới từ socket được ghép vào cùng cache (xem ChatSocketProvider).
 */
export const chatKeys = {
  all: ["chat"] as const,
  conversations: ["chat", "conversations"] as const,
  messages: (conversationId: string) => ["chat", "messages", conversationId] as const,
};

const MESSAGES_PAGE_SIZE = 30;

// ─── Gọi API ─────────────────────────────────────────────────────────────────
export const chatApi = {
  /** Mới → 201, đã có (cùng cặp + cùng tin, hoặc SUPPORT của tôi) → 200 hội thoại cũ */
  open: (input: OpenConversationInput) => api.post<Conversation>("/conversations", input).then((r) => r.data),

  listConversations: () =>
    api.get<Conversation[]>("/conversations", { params: { page: 1, pageSize: 50 } }).then((r) => r.data),

  /** Trang 1 = mới nhất */
  listMessages: (conversationId: string, page: number) =>
    api.get<ChatMessage[]>(`/conversations/${conversationId}/messages`, {
      params: { page, pageSize: MESSAGES_PAGE_SIZE },
    }),

  send: (conversationId: string, text: string) =>
    api.post<ChatMessage>(`/conversations/${conversationId}/messages`, { text }).then((r) => r.data),

  /** Đánh dấu đã đọc tới hiện tại; BE đẩy `read` cho người còn lại (RE.CHAT v1.3) */
  markRead: (conversationId: string) =>
    api.post<ReadEvent>(`/conversations/${conversationId}/read`).then((r) => r.data),
};

// ─── Ghép tin vào cache (dùng chung cho gửi và nhận qua socket) ──────────────
type MessagePages = InfiniteData<ApiEnvelope<ChatMessage[]>, number>;

/** Thêm tin vào đầu trang 1 (mới nhất); đã có (trùng id) thì bỏ qua. */
export const addMessageToCache = (qc: QueryClient, msg: ChatMessage) => {
  qc.setQueryData<MessagePages>(chatKeys.messages(msg.conversationId), (old) => {
    if (!old) return old; // chưa mở hội thoại này: lần mở sẽ tải từ server
    if (old.pages.some((p) => p.data.some((m) => m.id === msg.id))) return old;
    const [first, ...rest] = old.pages;
    return { ...old, pages: [{ ...first, data: [msg, ...first.data] }, ...rest] };
  });

  qc.setQueryData<Conversation[]>(chatKeys.conversations, (old) => {
    if (!old) return old;
    const idx = old.findIndex((c) => c.id === msg.conversationId);
    if (idx === -1) {
      // Hội thoại mới (người khác vừa mở): tải lại danh sách
      void qc.invalidateQueries({ queryKey: chatKeys.conversations });
      return old;
    }
    const updated = { ...old[idx], lastMessageAt: msg.createdAt, lastMessagePreview: msg.text.slice(0, 200) };
    return [updated, ...old.slice(0, idx), ...old.slice(idx + 1)];
  });
};

/** Tin của người khác tới hội thoại: tăng số chưa đọc (mở hội thoại sẽ gọi markRead đưa về 0). */
export const bumpUnread = (qc: QueryClient, conversationId: string) => {
  qc.setQueryData<Conversation[]>(chatKeys.conversations, (old) =>
    old?.map((c) => (c.id === conversationId ? { ...c, unreadCount: c.unreadCount + 1 } : c)),
  );
};

/**
 * Sự kiện `read`: ghi mốc đã đọc của người đó; nếu là mình thì hết tin chưa đọc. `lastReadAt = null` (admin chưa
 * tham gia hội thoại hỗ trợ: BE không lưu) thì không đổi gì, để số chưa đọc khớp với BE sau khi tải lại.
 */
export const applyRead = (qc: QueryClient, e: ReadEvent, meId: string | undefined) => {
  qc.setQueryData<Conversation[]>(chatKeys.conversations, (old) =>
    old?.map((c) =>
      c.id !== e.conversationId
        ? c
        : {
            ...c,
            unreadCount: e.userId === meId && e.lastReadAt ? 0 : c.unreadCount,
            participants: c.participants.map((p) =>
              p.userId === e.userId && e.lastReadAt ? { ...p, lastReadAt: e.lastReadAt } : p,
            ),
          },
    ),
  );
};

/** Sự kiện `presence`: cập nhật online của người đó ở mọi hội thoại. */
export const applyPresence = (qc: QueryClient, e: PresenceEvent) => {
  qc.setQueryData<Conversation[]>(chatKeys.conversations, (old) =>
    old?.map((c) =>
      c.participants.some((p) => p.userId === e.userId)
        ? { ...c, participants: c.participants.map((p) => (p.userId === e.userId ? { ...p, online: e.online } : p)) }
        : c,
    ),
  );
};

// ─── Hook ────────────────────────────────────────────────────────────────────
export const useConversations = (enabled = true) =>
  useQuery({
    queryKey: chatKeys.conversations,
    queryFn: chatApi.listConversations,
    enabled,
    staleTime: 30_000,
  });

/** Tin của một hội thoại, tải thêm tin cũ theo trang. `messages` trả theo thứ tự cũ → mới để hiển thị. */
export const useMessages = (conversationId: string | null) => {
  const query = useInfiniteQuery({
    queryKey: chatKeys.messages(conversationId ?? "none"),
    queryFn: ({ pageParam }) => chatApi.listMessages(conversationId!, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => {
      const { page = 1, totalPages = 1 } = last.meta;
      return page < totalPages ? page + 1 : undefined;
    },
    enabled: !!conversationId,
    staleTime: Infinity, // tin mới đến qua socket; nối lại socket thì làm mới (ChatSocketProvider)
  });
  // Phân trang theo số trang: có tin mới trong lúc đang xem thì các tin cũ bị đẩy lùi, trang sau trả lại vài tin
  // đã có ở trang trước → lọc trùng theo id (không mất tin vì tin không bị xóa)
  const messages = useMemo(() => {
    const seen = new Set<string>();
    return (query.data?.pages ?? [])
      .flatMap((p) => p.data)
      .filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)))
      .reverse();
  }, [query.data]);
  return { ...query, messages };
};

export const useSendMessage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, text }: { conversationId: string; text: string }) =>
      chatApi.send(conversationId, text),
    onSuccess: (msg) => addMessageToCache(qc, msg),
  });
};

export const useOpenConversation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: chatApi.open,
    onSuccess: () => qc.invalidateQueries({ queryKey: chatKeys.conversations }),
  });
};

/** Đánh dấu đã đọc; kết quả (của chính mình) đưa số chưa đọc về 0 ngay, không chờ socket. */
export const useMarkRead = (meId: string | undefined) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: chatApi.markRead,
    onSuccess: (e) => applyRead(qc, e, meId),
  });
};

/**
 * Tổng tin chat chưa đọc để hiện trên menu. Dùng chung danh sách hội thoại (cache React Query, socket tự cập nhật);
 * chưa đăng nhập → 0. Quản trị viên chỉ đếm hội thoại hỗ trợ (giống trang /admin/support).
 */
export const useChatUnreadTotal = (meId: string | undefined, supportOnly = false) => {
  const { data } = useConversations(!!meId);
  if (!meId || !data) return 0;
  return data
    .filter((c) => !supportOnly || c.type === "SUPPORT")
    .reduce((sum, c) => sum + c.unreadCount, 0);
};

/**
 * Đánh dấu đã đọc mọi hội thoại còn tin chưa đọc (BE không có route "đọc tất cả": gọi route 5 cho từng hội thoại).
 * Admin mở hội thoại hỗ trợ chưa trả lời: BE thêm admin vào hội thoại (RE.CHAT v1.4), nên cũng hết chưa đọc.
 */
export const useMarkAllRead = (meId: string | undefined) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => Promise.all(ids.map((id) => chatApi.markRead(id))),
    onSuccess: (events) => events.forEach((e) => applyRead(qc, e, meId)),
  });
};
