import { apiRequest, apiRequestAll } from '../../../shared/api/apiClient';
import {
  Deposit,
  DepositWithdrawal,
  ListingBrief,
  PublicUser,
} from '../types/landlord.types';

const byNewest = <T extends { createdAt: string }>(list: T[]) =>
  [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const landlordApi = {
  deposits: async () => byNewest(await apiRequestAll<Deposit>('/deposits/mine')),

  deposit: (id: string) => apiRequest<Deposit>(`/deposits/${id}`),

  confirmMoveOut: (id: string) =>
    apiRequest<Deposit>(`/deposits/${id}/confirm-move-out`, { method: 'POST' }),

  withdrawals: () => apiRequestAll<DepositWithdrawal>('/withdrawals/mine'),

  publicUser: (id: string) =>
    apiRequest<PublicUser>(`/users/${id}/public`, { auth: false }),

  listing: (id: string) =>
    apiRequest<ListingBrief>(`/listings/${id}`, { auth: false }),
};
