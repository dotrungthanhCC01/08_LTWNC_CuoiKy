// Kiểu dữ liệu chat — chép theo DTO của service notification
// (BE/.../services/notification/src/chat/dto/chat.dto.ts, thiết kế RE.CHAT v1.3)

export type ConversationType = 'TENANT_LANDLORD' | 'SUPPORT';

// Người trong hội thoại: lastReadAt = đọc tới đây (null = chưa đọc), online = đang có kết nối socket
export type ChatParticipant = {
  userId: string;
  fullName: string;
  lastReadAt: string | null;
  online: boolean;
};

export type Conversation = {
  id: string;
  type: ConversationType;
  listingId: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  createdAt: string;
  participants: ChatParticipant[];
  // Tin của người khác mà tôi chưa đọc
  unreadCount: number;
};

// Tin nhắn: response REST và payload sự kiện socket 'message' giống nhau
export type ChatMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
};

// Body POST /conversations: TENANT_LANDLORD bắt buộc participantId
export type OpenConversationInput =
  | { type: 'TENANT_LANDLORD'; participantId: string; listingId?: string }
  | { type: 'SUPPORT' };

// Sự kiện socket 'read' + kết quả POST /conversations/:id/read
export type ReadEvent = {
  conversationId: string;
  userId: string;
  lastReadAt: string | null;
};

// Sự kiện socket 'typing': người khác đang / ngừng nhập
export type TypingEvent = {
  conversationId: string;
  userId: string;
  isTyping: boolean;
};

// Sự kiện socket 'presence': một người cùng hội thoại vừa online / offline
export type PresenceEvent = {
  userId: string;
  online: boolean;
  lastSeenAt: string | null;
};

// Thẻ tin đăng trong chat: chỉ lấy vài trường của GET /listings/:id
export type ListingRef = {
  id: string;
  title: string;
  priceVnd: number;
  listingType: 'RENT' | 'SALE';
  images: { url: string; sortOrder: number }[];
};

// Giới hạn của BE: 1–2000 ký tự
export const MESSAGE_MAX_LENGTH = 2000;
