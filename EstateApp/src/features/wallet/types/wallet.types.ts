export type WithdrawalStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

export type Withdrawal = {
  id: string;
  depositId: string;
  ownerId: string;
  amountVnd: number;
  bankSnapshot: { bankName: string; accountHolder: string; accountLast4: string };
  status: WithdrawalStatus;
  reason: string | null;
  receiptId: string | null;
  processedAt: string | null;
  ownerConfirmedAt: string | null;
  receiptUrl?: string | null;
  createdAt: string;
};

export type WalletTxType = 'DEPOSIT_IN' | 'LATE_PAYMENT_IN' | 'WITHDRAW_OUT' | 'REFUND_OUT';

export type WalletTransaction = {
  id: string;
  type: WalletTxType;
  amountVnd: number;
  depositId: string | null;
  createdAt: string;
};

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
