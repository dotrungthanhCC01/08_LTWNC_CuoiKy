import { create } from 'zustand';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { notificationsApi } from '../api/notifications.api';
import { AppNotification } from '../types/notifications.types';

const PAGE_SIZE = 30;

// Danh sách thông báo giữ trong store để chuông (số chưa đọc) ở header,
// màn Thông báo và màn Chi tiết cùng đồng bộ; socket thêm thông báo mới vào đầu.
interface NotificationState {
  items: AppNotification[];
  page: number;
  totalPages: number;
  loaded: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;

  load: () => Promise<void>;
  loadMore: () => Promise<void>;
  // Thông báo mới từ socket (trùng id thì bỏ qua)
  receive: (n: AppNotification) => void;
  // Đổi giao diện ngay, gọi BE sau; BE lỗi thì trả lại như cũ
  markRead: (ids: string[]) => Promise<void>;
  markAllRead: () => Promise<void>;
  reset: () => void;
}

const initial = {
  items: [] as AppNotification[],
  page: 1,
  totalPages: 1,
  loaded: false,
  loading: false,
  loadingMore: false,
  error: null as string | null,
};

export const useNotificationStore = create<NotificationState>((set, get) => ({
  ...initial,

  load: async () => {
    set({ loading: true, error: null });
    try {
      const res = await notificationsApi.list(1, PAGE_SIZE);
      set({ items: res.items, page: 1, totalPages: res.totalPages, loaded: true });
    } catch (e) {
      set({ error: getErrorMessage(e) });
    } finally {
      set({ loading: false });
    }
  },

  loadMore: async () => {
    const { page, totalPages, loadingMore, loading } = get();
    if (loading || loadingMore || page >= totalPages) return;
    set({ loadingMore: true });
    try {
      const res = await notificationsApi.list(page + 1, PAGE_SIZE);
      // Có thông báo mới trong lúc xem → trang sau lặp lại vài cái cũ: lọc trùng theo id
      const seen = new Set(get().items.map(n => n.id));
      set({
        items: [...get().items, ...res.items.filter(n => !seen.has(n.id))],
        page: page + 1,
        totalPages: res.totalPages,
      });
    } catch {
      // Kéo xuống lần nữa sẽ thử lại
    } finally {
      set({ loadingMore: false });
    }
  },

  receive: n => {
    if (get().items.some(x => x.id === n.id)) return;
    set({ items: [n, ...get().items] });
  },

  markRead: async ids => {
    const unread = new Set(
      get().items.filter(n => ids.includes(n.id) && !n.readAt).map(n => n.id),
    );
    if (unread.size === 0) return;
    const before = get().items;
    const now = new Date().toISOString();
    set({ items: before.map(n => (unread.has(n.id) ? { ...n, readAt: now } : n)) });
    try {
      await Promise.all([...unread].map(id => notificationsApi.markRead(id)));
    } catch {
      set({ items: before });
    }
  },

  markAllRead: () =>
    get().markRead(get().items.filter(n => !n.readAt).map(n => n.id)),

  reset: () => set(initial),
}));

// Số chưa đọc cho chấm đỏ trên chuông
export const useUnreadNotificationCount = () =>
  useNotificationStore(s => s.items.reduce((sum, n) => sum + (n.readAt ? 0 : 1), 0));
