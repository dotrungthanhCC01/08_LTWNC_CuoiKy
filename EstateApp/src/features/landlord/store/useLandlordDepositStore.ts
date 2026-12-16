import { create } from 'zustand';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { landlordApi } from '../api/landlord.api';
import {
  Deposit,
  DepositWithdrawal,
  ListingBrief,
  PublicUser,
} from '../types/landlord.types';

// Đơn cọc của chủ trọ + lệnh rút (để biết đơn đã rút chưa) + tên người thuê / ảnh tin đã tải.
// Màn Đơn cọc và Chi tiết đơn dùng chung → bấm xác nhận ở chi tiết, quay lại danh sách đã đúng ngay.
interface LandlordDepositState {
  deposits: Deposit[];
  withdrawals: DepositWithdrawal[];
  loaded: boolean;
  loading: boolean;
  error: string | null;
  // null = đang tải hoặc lỗi
  tenants: Record<string, PublicUser | null>;
  listings: Record<string, ListingBrief | null>;

  load: () => Promise<void>;
  loadTenant: (id: string) => void;
  loadListing: (id: string) => void;
  // Thay 1 đơn sau khi BE trả đơn mới (xác nhận đơn, xác nhận trả phòng)
  replace: (d: Deposit) => void;
  reset: () => void;
}

const initial = {
  deposits: [] as Deposit[],
  withdrawals: [] as DepositWithdrawal[],
  loaded: false,
  loading: false,
  error: null as string | null,
  tenants: {} as Record<string, PublicUser | null>,
  listings: {} as Record<string, ListingBrief | null>,
};

export const useLandlordDepositStore = create<LandlordDepositState>((set, get) => ({
  ...initial,

  load: async () => {
    set({ loading: true, error: null });
    try {
      const [deposits, withdrawals] = await Promise.all([
        landlordApi.deposits(),
        landlordApi.withdrawals(),
      ]);
      set({ deposits, withdrawals, loaded: true });
    } catch (e) {
      set({ error: getErrorMessage(e) });
    } finally {
      set({ loading: false });
    }
  },

  loadTenant: id => {
    if (id in get().tenants) return;
    set(s => ({ tenants: { ...s.tenants, [id]: null } }));
    landlordApi
      .publicUser(id)
      .then(u => set(s => ({ tenants: { ...s.tenants, [id]: u } })))
      .catch(() => undefined); // không lấy được tên: thẻ hiện "Người thuê"
  },

  loadListing: id => {
    if (id in get().listings) return;
    set(s => ({ listings: { ...s.listings, [id]: null } }));
    landlordApi
      .listing(id)
      .then(l => set(s => ({ listings: { ...s.listings, [id]: l } })))
      .catch(() => undefined); // tin đã gỡ: thẻ hiện ảnh trống
  },

  replace: d =>
    set(s => ({ deposits: s.deposits.map(x => (x.id === d.id ? d : x)) })),

  reset: () => set(initial),
}));
