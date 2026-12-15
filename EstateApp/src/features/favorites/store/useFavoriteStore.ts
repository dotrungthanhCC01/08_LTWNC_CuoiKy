import { create } from 'zustand';
import { Alert } from 'react-native';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { ListingSummary } from '../../listings/types/listing.types';
import { favoritesApi } from '../api/favorites.api';

// Danh sách yêu thích lấy từ BE (GET /favorites), giữ trong store để
// trái tim ở mọi màn (trang chủ, tìm kiếm, chi tiết, bản đồ) cùng đồng bộ.
interface FavoriteState {
  items: ListingSummary[];
  ids: Record<string, true>;
  loaded: boolean;
  loading: boolean;
  error: string | null;

  load: () => Promise<void>;
  // Bấm trái tim: đổi giao diện ngay, gọi BE sau; BE lỗi thì trả lại như cũ
  toggle: (listing: ListingSummary) => Promise<void>;
  reset: () => void;
}

const toIds = (items: ListingSummary[]) =>
  Object.fromEntries(items.map(i => [i.id, true as const]));

export const useFavoriteStore = create<FavoriteState>((set, get) => ({
  items: [],
  ids: {},
  loaded: false,
  loading: false,
  error: null,

  load: async () => {
    set({ loading: true, error: null });
    try {
      const items = await favoritesApi.list();
      set({ items, ids: toIds(items), loaded: true });
    } catch (e) {
      set({ error: getErrorMessage(e) });
    } finally {
      set({ loading: false });
    }
  },

  toggle: async listing => {
    const before = get().items;
    const isFav = !!get().ids[listing.id];
    const next = isFav
      ? before.filter(i => i.id !== listing.id)
      : [listing, ...before];
    set({ items: next, ids: toIds(next) });
    try {
      if (isFav) await favoritesApi.remove(listing.id);
      else await favoritesApi.add(listing.id);
    } catch (e) {
      set({ items: before, ids: toIds(before) });
      Alert.alert('Không lưu được', getErrorMessage(e));
    }
  },

  reset: () => set({ items: [], ids: {}, loaded: false, error: null }),
}));
