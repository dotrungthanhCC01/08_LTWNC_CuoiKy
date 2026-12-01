/**
 * Kiểu dữ liệu chat, khớp service notification của BE (thiết kế RE.CHAT, /api/v1/conversations).
 */
export type ConversationType = "TENANT_LANDLORD" | "SUPPORT";

export interface ChatParticipant {
  userId: string;
  /** Tên từ bản chụp của BE; thiếu thì "Người dùng" */
  fullName: string;
  /** Đọc tới thời điểm này (đã xem, RE.CHAT v1.3); null = chưa đọc */
  lastReadAt: string | null;
  /** Đang có kết nối (online) */
  online: boolean;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  listingId: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  createdAt: string;
  participants: ChatParticipant[];
  /** Tin của người khác mình chưa đọc */
  unreadCount: number;
}

/** Tin nhắn: response REST và payload sự kiện socket `message` giống nhau */
export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
}

/** Sự kiện socket `typing` từ BE (RE.CHAT v1.3): người khác trong hội thoại đang/ngừng nhập */
export interface TypingEvent {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

/** Sự kiện socket `read` và kết quả POST /conversations/:id/read (RE.CHAT v1.3) */
export interface ReadEvent {
  conversationId: string;
  userId: string;
  lastReadAt: string | null;
}

/** Sự kiện socket `presence`: một người cùng hội thoại vừa online/offline (RE.CHAT v1.3) */
export interface PresenceEvent {
  userId: string;
  online: boolean;
  lastSeenAt: string | null;
}

/** Body POST /conversations */
export type OpenConversationInput =
  | { type: "TENANT_LANDLORD"; participantId: string; listingId?: string }
  | { type: "SUPPORT" };

/** Giới hạn của BE: 1–2000 ký tự */
export const MESSAGE_MAX_LENGTH = 2000;
