import {
  apiRequest,
  apiRequestPaginated,
} from '../../../shared/api/apiClient';
import {
  ChatMessage,
  Conversation,
  ListingRef,
  OpenConversationInput,
  ReadEvent,
} from '../types/chat.types';

export const MESSAGES_PAGE_SIZE = 30;

// API chat — service notification (/api/v1/conversations), cần đăng nhập.
// Tin mới của người khác KHÔNG cần gọi lại API: tới qua socket (realtime/chatRealtime.ts)
export const chatApi = {
  // Mới → 201, đã có (cùng cặp người, hoặc kênh hỗ trợ của tôi) → 200 trả hội thoại cũ
  open: (input: OpenConversationInput) =>
    apiRequest<Conversation>('/conversations', { method: 'POST', body: input }),

  // Mới hoạt động trước
  listConversations: () =>
    apiRequest<Conversation[]>('/conversations', {
      query: { page: 1, pageSize: 50 },
    }),

  // Trang 1 = mới nhất
  listMessages: (conversationId: string, page: number) =>
    apiRequestPaginated<ChatMessage>(`/conversations/${conversationId}/messages`, {
      query: { page, pageSize: MESSAGES_PAGE_SIZE },
    }),

  send: (conversationId: string, text: string) =>
    apiRequest<ChatMessage>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: { text },
    }),

  // Đánh dấu đã đọc tới hiện tại; BE đẩy 'read' cho người còn lại (hiện "Đã xem")
  markRead: (conversationId: string) =>
    apiRequest<ReadEvent>(`/conversations/${conversationId}/read`, {
      method: 'POST',
    }),

  // Thẻ tin đăng được nhắc trong tin nhắn (service listing, công khai)
  listingRef: (listingId: string) =>
    apiRequest<ListingRef>(`/listings/${listingId}`, { auth: false }),
};
