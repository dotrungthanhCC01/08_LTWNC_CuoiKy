export type CreateDepositInput = {
  listingId: string;
};

export type CreatedDeposit = {
  depositId: string;
  status: 'PENDING_PAYMENT';
  listingId: string;
  amountVnd: number;
  expiresAt: string;
  holdRemainingSeconds: number;
  checkoutUrl: string;
  qrCode: string;
};

export type DepositStatus = 'PENDING_PAYMENT' | 'PAID' | 'EXPIRED' | 'CANCELLED' | 'REFUND_REQUESTED' | 'REFUNDED' | 'RELEASED' | 'WITHDRAWN';
export type ReleaseTrigger = 'TENANT' | 'AUTO';
export type DepositAction = 'CONFIRM_MOVE_IN' | 'REQUEST_REFUND' | 'ACKNOWLEDGE' | 'HAND_OVER' | 'REQUEST_MOVE_OUT' | 'CANCEL_MOVE_OUT' | 'CONFIRM_MOVE_OUT';

export type Deposit = {
  id: string;
  listingId: string;
  listingTitle: string;
  tenantId: string;
  ownerId: string;
  amountVnd: number;
  status: DepositStatus;
  paidAt: string | null;
  refundDeadlineAt: string | null;
  autoReleaseAt: string | null;
  adminConfirmedAt: string | null;
  sellerAcknowledgedAt: string | null;
  releasedAt: string | null;
  releaseTrigger: ReleaseTrigger | null;
  refundedAt: string | null;
  withdrawnAt: string | null;
  moveOutRequestedAt: string | null;
  movedOutAt: string | null;
  createdAt: string;
  allowedActions: DepositAction[];
  checkoutUrl?: string | null;
  qrCode?: string | null;
  expiresAt?: string;
};
export type RefundStatus = 'PENDING_ADMIN' | 'COMPLETED' | 'REJECTED' | 'FAILED';
export interface Refund {
  id: string;
  depositId: string;
  requesterType: 'TENANT' | 'SYSTEM';
  amountVnd: number;
  status: RefundStatus;
  reason: string | null;
  processedAt: string | null;
  tenantConfirmedAt: string | null;
  receiptUrl?: string | null;
  createdAt: string;
}
