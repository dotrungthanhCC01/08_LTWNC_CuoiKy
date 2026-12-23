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

export const chatApi = {
  open: (input: OpenConversationInput) =>
    apiRequest<Conversation>('/conversations', { method: 'POST', body: input }),

  listConversations: () =>
    apiRequest<Conversation[]>('/conversations', {
      query: { page: 1, pageSize: 50 },
    }),

  listMessages: (conversationId: string, page: number) =>
    apiRequestPaginated<ChatMessage>(`/conversations/${conversationId}/messages`, {
      query: { page, pageSize: MESSAGES_PAGE_SIZE },
    }),

  send: (conversationId: string, text: string) =>
    apiRequest<ChatMessage>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: { text },
    }),

  markRead: (conversationId: string) =>
    apiRequest<ReadEvent>(`/conversations/${conversationId}/read`, {
      method: 'POST',
    }),

  listingRef: (listingId: string) =>
    apiRequest<ListingRef>(`/listings/${listingId}`, { auth: false }),
};
