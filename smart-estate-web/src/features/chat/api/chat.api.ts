import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData, type QueryClient } from "@tanstack/react-query";
import { api, type ApiEnvelope } from "@/lib/axios";
import type { ChatMessage, Conversation, OpenConversationInput } from "@/features/chat/types/chat.types";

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
  const messages = (query.data?.pages ?? []).flatMap((p) => p.data).slice().reverse();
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
