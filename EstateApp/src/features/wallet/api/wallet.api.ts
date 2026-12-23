import {
  ApiError,
  apiRequest,
  apiRequestAll,
  newIdempotencyKey,
} from '../../../shared/api/apiClient';
import {
  BankAccount,
  BankAccountInput,
  WalletDeposit,
  WalletTransaction,
  Withdrawal,
} from '../types/wallet.types';

const byNewest = <T extends { createdAt: string }>(list: T[]) =>
  [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const walletApi = {
  deposits: async () => byNewest(await apiRequestAll<WalletDeposit>('/deposits/mine')),

  withdrawals: async () => byNewest(await apiRequestAll<Withdrawal>('/withdrawals/mine')),

  transactions: async () =>
    byNewest(await apiRequestAll<WalletTransaction>('/payments/transactions/mine')),

  createWithdrawal: (depositId: string) =>
    apiRequest<Withdrawal>('/withdrawals', {
      method: 'POST',
      body: { depositId },
      headers: { 'Idempotency-Key': newIdempotencyKey() },
    }),

  confirmReceived: (id: string) =>
    apiRequest<Withdrawal>(`/withdrawals/${id}/confirm-received`, { method: 'POST' }),

  bankAccount: async (): Promise<BankAccount | null> => {
    try {
      return await apiRequest<BankAccount>('/users/me/bank-account');
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  },

  saveBankAccount: (input: BankAccountInput) =>
    apiRequest<BankAccount>('/users/me/bank-account', { method: 'PUT', body: input }),
};
