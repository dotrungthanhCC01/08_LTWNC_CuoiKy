// Kiểu dữ liệu ví / rút tiền phía chủ trọ — chép theo DTO của service payment
// (BE/.../services/payment/src/payment/dto/payout.dto.ts) và identity (bank-account.dto.ts)

export type WithdrawalStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

// Lệnh rút: chủ trọ tạo theo 1 đơn → admin chuyển khoản tay + tải chứng từ → chủ trọ bấm "Đã nhận tiền"
export type Withdrawal = {
  id: string;
  depositId: string;
  ownerId: string;
  amountVnd: number;
  bankSnapshot: { bankName: string; accountHolder: string; accountLast4: string };
  status: WithdrawalStatus;
  // Lý do admin từ chối (FAILED)
  reason: string | null;
  receiptId: string | null;
  processedAt: string | null;
  ownerConfirmedAt: string | null;
  // Link xem ảnh chứng từ (hết hạn sau ~15 phút → tải lại danh sách để có link mới)
  receiptUrl?: string | null;
  createdAt: string;
};

export type WalletTxType = 'DEPOSIT_IN' | 'LATE_PAYMENT_IN' | 'WITHDRAW_OUT' | 'REFUND_OUT';

// Dòng sổ ví trung gian liên quan tới tôi (GET /payments/transactions/mine)
export type WalletTransaction = {
  id: string;
  type: WalletTxType;
  amountVnd: number;
  depositId: string | null;
  createdAt: string;
};

// Tài khoản nhận tiền (chỉ có 4 số cuối, BE không trả số đầy đủ)
export type BankAccount = {
  bankName: string;
  accountHolder: string;
  accountLast4: string;
  updatedAt: string;
};

export type BankAccountInput = {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
};

// Vài trường của đơn cọc cần để tính tiền (GET /deposits/mine, service rental)
export type WalletDeposit = {
  id: string;
  listingId: string;
  listingTitle: string;
  amountVnd: number;
  status:
    | 'PENDING_PAYMENT'
    | 'PAID'
    | 'EXPIRED'
    | 'CANCELLED'
    | 'REFUND_REQUESTED'
    | 'REFUNDED'
    | 'RELEASED'
    | 'WITHDRAWN';
  releasedAt: string | null;
  refundedAt: string | null;
  createdAt: string;
};
