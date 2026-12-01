/**
 * Kiểu dữ liệu chat, khớp service notification của BE (thiết kế RE.CHAT, /api/v1/conversations).
 */
export type ConversationType = "TENANT_LANDLORD" | "SUPPORT";

export interface ChatParticipant {
  userId: string;
  /** Tên từ bản chụp của BE; thiếu thì "Người dùng" */
  fullName: string;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  listingId: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  createdAt: string;
  participants: ChatParticipant[];
}

/** Tin nhắn: response REST và payload sự kiện socket `message` giống nhau */
export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
}

/** Sự kiện socket `typing` từ BE (RE.CHAT v1.2): người khác trong hội thoại đang/ngừng nhập */
export interface TypingEvent {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

/** Body POST /conversations */
export type OpenConversationInput =
  | { type: "TENANT_LANDLORD"; participantId: string; listingId?: string }
  | { type: "SUPPORT" };

/** Giới hạn của BE: 1–2000 ký tự */
export const MESSAGE_MAX_LENGTH = 2000;
