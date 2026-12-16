import { create } from 'zustand';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { myListingsApi } from '../api/myListings.api';
import { MyListing } from '../types/landlord.types';

// Tin đăng của tôi (GET /listings/mine). Màn Chi tiết / Sửa / Đăng tin dùng chung:
// sửa, ẩn, xóa, đăng mới ở 1 màn thì màn kia đúng ngay, không phải tải lại.
interface MyListingState {
  listings: MyListing[];
  loaded: boolean;
  loading: boolean;
  error: string | null;

  load: () => Promise<void>;
  // Thêm mới hoặc thay tin vừa được BE trả về
  upsert: (l: MyListing) => void;
  drop: (id: string) => void;
  reset: () => void;
}

const initial = {
  listings: [] as MyListing[],
  loaded: false,
  loading: false,
  error: null as string | null,
};

export const useMyListingStore = create<MyListingState>((set, get) => ({
  ...initial,

  load: async () => {
    set({ loading: true, error: null });
    try {
      set({ listings: await myListingsApi.mine(), loaded: true });
    } catch (e) {
      set({ error: getErrorMessage(e) });
    } finally {
      set({ loading: false });
    }
  },

  upsert: l => {
    const exists = get().listings.some(x => x.id === l.id);
    set({ listings: exists ? get().listings.map(x => (x.id === l.id ? l : x)) : [l, ...get().listings] });
  },

  drop: id => set({ listings: get().listings.filter(x => x.id !== id) }),

  reset: () => set(initial),
}));
