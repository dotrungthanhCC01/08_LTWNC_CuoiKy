import { create } from 'zustand';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { chatApi } from '../api/chat.api';
import {
  ChatMessage,
  Conversation,
  ListingRef,
  OpenConversationInput,
  PresenceEvent,
  ReadEvent,
  TypingEvent,
} from '../types/chat.types';

// Tin của 1 hội thoại. items xếp MỚI → CŨ (khớp FlatList inverted và trang 1 = mới nhất của BE)
export type Thread = {
  items: ChatMessage[];
  page: number;
  totalPages: number;
  loaded: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
};

const emptyThread: Thread = {
  items: [],
  page: 0,
  totalPages: 1,
  loaded: false,
  loading: false,
  loadingMore: false,
  error: null,
};

// Phòng hờ mất tín hiệu "ngừng gõ" (bên kia rớt mạng): quá 5 giây không nhận thêm thì tự tắt
const TYPING_EXPIRE_MS = 5_000;

interface ChatState {
  conversations: Conversation[];
  loaded: boolean;
  loading: boolean;
  error: string | null;
  connected: boolean;
  threads: Record<string, Thread>;
  // conversationId → (userId → hết hạn lúc nào, ms)
  typing: Record<string, Record<string, number>>;
  // Hội thoại đang mở trên màn hình: tin tới đây không tính "chưa đọc"
  activeId: string | null;
  // Thẻ tin đăng: null = đang tải, false = lỗi / tin đã gỡ
  listingRefs: Record<string, ListingRef | null | false>;

  loadConversations: () => Promise<void>;
  open: (input: OpenConversationInput) => Promise<Conversation>;
  loadMessages: (conversationId: string) => Promise<void>;
  loadOlder: (conversationId: string) => Promise<void>;
  send: (conversationId: string, text: string) => Promise<ChatMessage>;
  markRead: (conversationId: string, meId: string) => Promise<void>;
  setActive: (conversationId: string | null) => void;
  loadListingRef: (listingId: string) => void;

  // Sự kiện socket
  setConnected: (connected: boolean) => void;
  receiveMessage: (msg: ChatMessage, meId: string) => void;
  applyRead: (e: ReadEvent, meId: string) => void;
  applyPresence: (e: PresenceEvent) => void;
  applyTyping: (e: TypingEvent, meId: string) => void;
  expireTyping: () => void;

  reset: () => void;
}

const initial = {
  conversations: [] as Conversation[],
  loaded: false,
  loading: false,
  error: null as string | null,
  connected: false,
  threads: {} as Record<string, Thread>,
  typing: {} as Record<string, Record<string, number>>,
  activeId: null as string | null,
  listingRefs: {} as Record<string, ListingRef | null | false>,
};

// Ghép tin mới vào đầu (bỏ trùng id: tin mình gửi về cả qua REST lẫn socket)
const prepend = (items: ChatMessage[], msg: ChatMessage) =>
  items.some(m => m.id === msg.id) ? items : [msg, ...items];

export const useChatStore = create<ChatState>((set, get) => {
  const patchThread = (id: string, patch: Partial<Thread>) =>
    set(s => ({ threads: { ...s.threads, [id]: { ...(s.threads[id] ?? emptyThread), ...patch } } }));

  const withoutTyping = (conversationId: string, userId: string) => {
    const current = get().typing[conversationId];
    if (!current?.[userId]) return get().typing;
    const rest = { ...current };
    delete rest[userId];
    return { ...get().typing, [conversationId]: rest };
  };

  return {
    ...initial,

    loadConversations: async () => {
      set({ loading: true, error: null });
      try {
        set({ conversations: await chatApi.listConversations(), loaded: true });
      } catch (e) {
        set({ error: getErrorMessage(e) });
      } finally {
        set({ loading: false });
      }
    },

    open: async input => {
      const conv = await chatApi.open(input);
      set(s => ({
        conversations: s.conversations.some(c => c.id === conv.id)
          ? s.conversations.map(c => (c.id === conv.id ? conv : c))
          : [conv, ...s.conversations],
      }));
      return conv;
    },

    loadMessages: async id => {
      patchThread(id, { loading: true, error: null });
      try {
        const res = await chatApi.listMessages(id, 1);
        // Giữ tin tới qua socket trong lúc đang tải (mới hơn trang 1)
        const fresh = res.items;
        const extra = (get().threads[id]?.items ?? []).filter(
          m => !fresh.some(f => f.id === m.id) && m.createdAt > (fresh[0]?.createdAt ?? ''),
        );
        patchThread(id, {
          items: [...extra, ...fresh],
          page: 1,
          totalPages: res.totalPages,
          loaded: true,
        });
      } catch (e) {
        patchThread(id, { error: getErrorMessage(e) });
      } finally {
        patchThread(id, { loading: false });
      }
    },

    loadOlder: async id => {
      const t = get().threads[id];
      if (!t?.loaded || t.loading || t.loadingMore || t.page >= t.totalPages) return;
      patchThread(id, { loadingMore: true });
      try {
        const res = await chatApi.listMessages(id, t.page + 1);
        // Có tin mới trong lúc xem → trang sau lặp lại vài tin: lọc trùng theo id
        const seen = new Set(get().threads[id].items.map(m => m.id));
        patchThread(id, {
          items: [...get().threads[id].items, ...res.items.filter(m => !seen.has(m.id))],
          page: t.page + 1,
          totalPages: res.totalPages,
        });
      } catch {
        // Cuộn lên lần nữa sẽ thử lại
      } finally {
        patchThread(id, { loadingMore: false });
      }
    },

    send: async (id, text) => {
      const msg = await chatApi.send(id, text);
      // Tin của mình: ghép ngay, không chờ socket (socket tới sau sẽ bị bỏ trùng)
      const meId = msg.senderId;
      get().receiveMessage(msg, meId);
      return msg;
    },

    markRead: async (id, meId) => {
      const conv = get().conversations.find(c => c.id === id);
      if (conv && conv.unreadCount === 0 && conv.lastMessageAt === null) return;
      try {
        get().applyRead(await chatApi.markRead(id), meId);
      } catch {
        // Lần mở sau sẽ đánh dấu lại
      }
    },

    setActive: id => set({ activeId: id }),

    loadListingRef: listingId => {
      if (listingId in get().listingRefs) return;
      set(s => ({ listingRefs: { ...s.listingRefs, [listingId]: null } }));
      chatApi
        .listingRef(listingId)
        .then(ref => set(s => ({ listingRefs: { ...s.listingRefs, [listingId]: ref } })))
        // Tin đã gỡ / lỗi: false → thẻ hiện "Tin đăng không còn"
        .catch(() => set(s => ({ listingRefs: { ...s.listingRefs, [listingId]: false } })));
    },

    setConnected: connected =>
      set(connected ? { connected } : { connected, typing: {} }),

    receiveMessage: (msg, meId) => {
      const { threads, conversations, activeId } = get();
      const thread = threads[msg.conversationId];
      if (thread?.loaded) {
        patchThread(msg.conversationId, { items: prepend(thread.items, msg) });
      }

      const idx = conversations.findIndex(c => c.id === msg.conversationId);
      if (idx === -1) {
        // Hội thoại mới (người khác vừa nhắn lần đầu): tải lại danh sách
        get().loadConversations();
      } else {
        const c = conversations[idx];
        const fromOther = msg.senderId !== meId;
        const updated: Conversation = {
          ...c,
          lastMessageAt: msg.createdAt,
          lastMessagePreview: msg.text.slice(0, 200),
          unreadCount:
            fromOther && activeId !== msg.conversationId ? c.unreadCount + 1 : c.unreadCount,
        };
        // Đưa hội thoại vừa có tin lên đầu
        set({
          conversations: [updated, ...conversations.slice(0, idx), ...conversations.slice(idx + 1)],
        });
      }
      // Người gửi đã gửi xong → tắt "đang nhập" của họ
      set({ typing: withoutTyping(msg.conversationId, msg.senderId) });
    },

    // Ghi mốc đã đọc của người đó; là mình thì hết tin chưa đọc.
    // lastReadAt = null (admin chưa vào kênh hỗ trợ: BE không lưu) thì không đổi gì
    applyRead: (e, meId) =>
      set(s => ({
        conversations: s.conversations.map(c =>
          c.id !== e.conversationId || !e.lastReadAt
            ? c
            : {
                ...c,
                unreadCount: e.userId === meId ? 0 : c.unreadCount,
                participants: c.participants.map(p =>
                  p.userId === e.userId ? { ...p, lastReadAt: e.lastReadAt } : p,
                ),
              },
        ),
      })),

    applyPresence: e =>
      set(s => ({
        conversations: s.conversations.map(c =>
          c.participants.some(p => p.userId === e.userId)
            ? {
                ...c,
                participants: c.participants.map(p =>
                  p.userId === e.userId ? { ...p, online: e.online } : p,
                ),
              }
            : c,
        ),
      })),

    applyTyping: (e, meId) => {
      if (e.userId === meId) return;
      if (!e.isTyping) {
        set({ typing: withoutTyping(e.conversationId, e.userId) });
        return;
      }
      set(s => ({
        typing: {
          ...s.typing,
          [e.conversationId]: {
            ...s.typing[e.conversationId],
            [e.userId]: Date.now() + TYPING_EXPIRE_MS,
          },
        },
      }));
    },

    expireTyping: () => {
      const now = Date.now();
      let removed = false;
      const next: ChatState['typing'] = {};
      for (const [cid, users] of Object.entries(get().typing)) {
        const alive = Object.entries(users).filter(([, exp]) => exp > now);
        if (alive.length !== Object.keys(users).length) removed = true;
        next[cid] = Object.fromEntries(alive);
      }
      if (removed) set({ typing: next });
    },

    reset: () => set(initial),
  };
});

// Hội thoại hiện ở danh sách: ẩn hội thoại chưa có tin nào (bấm "Nhắn tin" rồi không gửi),
// giống web / Messenger: tin đầu tiên gửi đi thì mới hiện ở cả 2 bên
export const visibleConversations = (list: Conversation[]) =>
  list.filter(c => c.lastMessageAt !== null);

// Tổng tin chưa đọc cho chấm đỏ trên nút chat ở header
export const useUnreadChatCount = () =>
  useChatStore(s =>
    visibleConversations(s.conversations).reduce((sum, c) => sum + c.unreadCount, 0),
  );
