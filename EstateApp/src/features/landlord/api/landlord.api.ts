import { apiRequest, apiRequestAll } from '../../../shared/api/apiClient';
import {
  Deposit,
  DepositWithdrawal,
  ListingBrief,
  PublicUser,
} from '../types/landlord.types';

const byNewest = <T extends { createdAt: string }>(list: T[]) =>
  [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

// API đơn cọc phía chủ trọ — service rental (/api/v1/deposits), cần đăng nhập role LANDLORD
export const landlordApi = {
  // Đơn cọc vào các tin của tôi, mới nhất trước
  deposits: async () => byNewest(await apiRequestAll<Deposit>('/deposits/mine')),

  deposit: (id: string) => apiRequest<Deposit>(`/deposits/${id}`),

  // Xác nhận đã nhận đơn (sau khi admin xác nhận đã nhận tiền cọc)
  acknowledge: (id: string) =>
    apiRequest<Deposit>(`/deposits/${id}/acknowledge`, { method: 'POST' }),

  // Xác nhận người thuê đã trả phòng → tin về "Khả dụng"
  confirmMoveOut: (id: string) =>
    apiRequest<Deposit>(`/deposits/${id}/confirm-move-out`, { method: 'POST' }),

  // Lệnh rút của tôi (service payment) — để biết đơn nào đã tạo lệnh rút
  withdrawals: () => apiRequestAll<DepositWithdrawal>('/withdrawals/mine'),

  // Tên + SĐT người thuê (identity, công khai)
  publicUser: (id: string) =>
    apiRequest<PublicUser>(`/users/${id}/public`, { auth: false }),

  // Ảnh bìa + giá của tin (listing, công khai)
  listing: (id: string) =>
    apiRequest<ListingBrief>(`/listings/${id}`, { auth: false }),
};
