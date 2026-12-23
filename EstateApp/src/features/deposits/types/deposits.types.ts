// Kiểu dữ liệu của feature "deposits" — chép theo DTO bên BE (BE/services/.../dto)
export type CreateDepositInput = {
  listingId: string;
};

export type CreatedDeposit = {
  depositId: string; // chú ý: là depositId, không phải id
  status: 'PENDING_PAYMENT';
  listingId: string;
  amountVnd: number;
  expiresAt: string; // ISO date-time: hạn giữ chỗ 10 phút = hạn link payOS
  holdRemainingSeconds: number; // số giây giữ chỗ còn lại
  checkoutUrl: string; // trang thanh toán payOS
  qrCode: string; // chuỗi VietQR, đưa vào thư viện vẽ QR để hiện mã
};

// Trạng thái đơn (DEPOSIT_STATUSES trong entities/deposit.entity.ts)
// PENDING_PAYMENT: đang giữ chỗ chờ tiền (10 phút) · PAID: tiền đã vào ví trung gian · EXPIRED: hết 10 phút chưa trả
// CANCELLED: bị hủy · REFUND_REQUESTED/REFUNDED: xin hoàn / đã hoàn 70% · RELEASED: đã giải ngân cho chủ trọ · WITHDRAWN: chủ trọ đã rút
export type DepositStatus = 'PENDING_PAYMENT' | 'PAID' | 'EXPIRED' | 'CANCELLED' | 'REFUND_REQUESTED' | 'REFUNDED' | 'RELEASED' | 'WITHDRAWN';
export type ReleaseTrigger = 'TENANT' | 'AUTO';
// Các thao tác BE cho phép với đơn hiện tại (allowedActions) → app dựa vào đây để hiện nút
export type DepositAction = 'CONFIRM_MOVE_IN' | 'REQUEST_REFUND' | 'ACKNOWLEDGE' | 'HAND_OVER' | 'REQUEST_MOVE_OUT' | 'CANCEL_MOVE_OUT' | 'CONFIRM_MOVE_OUT';

// Một đơn đặt cọc: GET /deposits/:id, GET /deposits/mine, các thao tác đổi trạng thái (DepositDto)
export type Deposit = {
  id: string;
  listingId: string;
  listingTitle: string;
  tenantId: string;
  ownerId: string;
  amountVnd: number;
  status: DepositStatus;
  paidAt: string | null;
  refundDeadlineAt: string | null; // hạn xin hoàn 70% (48 giờ sau khi trả)
  autoReleaseAt: string | null; // mốc tự giải ngân cho chủ trọ (3 ngày)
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
  // Chỉ có khi đơn đang PENDING_PAYMENT và người gọi là người thuê
  checkoutUrl?: string | null;
  qrCode?: string | null;
  expiresAt?: string;
};