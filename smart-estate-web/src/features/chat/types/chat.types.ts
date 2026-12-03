import type { Dto } from "@/types/api";

/**
 * Kiểu dữ liệu chat của service notification (thiết kế RE.CHAT, /api/v1/conversations).
 * Phần REST sinh từ OpenAPI (src/types/api). Sự kiện socket (typing, presence) không nằm trong OpenAPI
 * nên khai tay theo thiết kế RE.CHAT v1.3.
 */
/** Người trong hội thoại: `lastReadAt` = đọc tới đây (null = chưa đọc), `online` = đang có kết nối */
export type ChatParticipant = Dto<"notification", "ParticipantDto">;
/** `unreadCount`: tin của người khác mình chưa đọc */
export type Conversation = Dto<"notification", "ConversationDto">;
export type ConversationType = Conversation["type"];

/** Tin nhắn: response REST và payload sự kiện socket `message` giống nhau */
export type ChatMessage = Dto<"notification", "MessageDto">;

/** Sự kiện socket `typing` từ BE (RE.CHAT v1.3): người khác trong hội thoại đang/ngừng nhập */
export interface TypingEvent {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

/** Sự kiện socket `read` và kết quả POST /conversations/:id/read (RE.CHAT v1.3) */
export type ReadEvent = Dto<"notification", "ReadReceiptDto">;

/** Sự kiện socket `presence`: một người cùng hội thoại vừa online/offline (RE.CHAT v1.3) */
export interface PresenceEvent {
  userId: string;
  online: boolean;
  lastSeenAt: string | null;
}

/**
 * Body POST /conversations. Chặt hơn `OpenConversationDto` của BE (DTO để participantId tùy chọn, BE kiểm lúc chạy):
 * TENANT_LANDLORD thì bắt buộc participantId ngay lúc biên dịch. `satisfies` dưới bảo đảm vẫn khớp DTO.
 */
export type OpenConversationInput =
  | { type: "TENANT_LANDLORD"; participantId: string; listingId?: string }
  | { type: "SUPPORT" };
type _OpenConversationMatchesDto = OpenConversationInput extends Dto<"notification", "OpenConversationDto"> ? true : never;
const _openConversationMatchesDto: _OpenConversationMatchesDto = true;
void _openConversationMatchesDto;

/** Giới hạn của BE: 1–2000 ký tự */
export const MESSAGE_MAX_LENGTH = 2000;
