export type ConversationType = 'TENANT_LANDLORD' | 'SUPPORT';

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
  unreadCount: number;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
};

export type OpenConversationInput =
  | { type: 'TENANT_LANDLORD'; participantId: string; listingId?: string }
  | { type: 'SUPPORT' };

export type ReadEvent = {
  conversationId: string;
  userId: string;
  lastReadAt: string | null;
};

export type TypingEvent = {
  conversationId: string;
  userId: string;
  isTyping: boolean;
};

export type PresenceEvent = {
  userId: string;
  online: boolean;
  lastSeenAt: string | null;
};

export type ListingRef = {
  id: string;
  title: string;
  priceVnd: number;
  listingType: 'RENT' | 'SALE';
  images: { url: string; sortOrder: number }[];
};

export const MESSAGE_MAX_LENGTH = 2000;
