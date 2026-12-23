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

// API ví / rút tiền của chủ trọ.
// Lưu ý: chủ trọ KHÔNG có API số dư ví (GET /admin/wallet chỉ admin) → "Có thể rút" tính từ đơn cọc + lệnh rút
export const walletApi = {
  // Đơn cọc vào tin của tôi (service rental)
  deposits: async () => byNewest(await apiRequestAll<WalletDeposit>('/deposits/mine')),

  // Lệnh rút của tôi (service payment)
  withdrawals: async () => byNewest(await apiRequestAll<Withdrawal>('/withdrawals/mine')),

  // Sổ ví trung gian liên quan tới tôi
  transactions: async () =>
    byNewest(await apiRequestAll<WalletTransaction>('/payments/transactions/mine')),

  // Tạo lệnh rút cho 1 đơn: chỉ gửi depositId, số tiền + tài khoản nhận do BE lấy. Bắt buộc Idempotency-Key
  createWithdrawal: (depositId: string) =>
    apiRequest<Withdrawal>('/withdrawals', {
      method: 'POST',
      body: { depositId },
      headers: { 'Idempotency-Key': newIdempotencyKey() },
    }),

  // Bấm "Đã nhận tiền" sau khi admin chuyển khoản kèm chứng từ
  confirmReceived: (id: string) =>
    apiRequest<Withdrawal>(`/withdrawals/${id}/confirm-received`, { method: 'POST' }),

  // Tài khoản nhận tiền (identity). Chưa khai → null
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
