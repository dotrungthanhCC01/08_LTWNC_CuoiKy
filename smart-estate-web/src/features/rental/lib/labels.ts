import type { DepositStatus, ViewingStatus } from "@/features/rental/api/rental.api";
import type { RefundStatus, WalletTxType, WithdrawalStatus } from "@/features/payments/api/payments.api";

/** Nhãn + màu trạng thái dùng chung (người thuê, chủ trọ, admin) */
/**
 * Bộ màu trạng thái DÙNG CHUNG cho cả người thuê, chủ trọ, quản trị viên:
 * neutral = đã đóng/không còn việc · info = đang chờ bên khác · warning = cần ai đó làm gì · success = xong · danger = bị từ chối
 */
export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

/** Màu số tiền giao dịch dùng chung: tiền vào (+) xanh lá · tiền ra (−) màu chữ thường · không đổi số dư: xám */
export const MONEY_CLS = {
  in: "text-emerald-600 dark:text-emerald-400",
  out: "text-zinc-900 dark:text-white",
  none: "text-zinc-400",
  /** Ô icon mũi tên cạnh dòng giao dịch */
  inIcon: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  outIcon: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
} as const;

export const TONE_CLS: Record<Tone, string> = {
  neutral: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  info: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  danger: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
};

export const VIEWING_STATUS: Record<ViewingStatus, { label: string; tone: Tone }> = {
  REQUESTED: { label: "Đợi chủ trọ xác nhận", tone: "warning" },
  CONFIRMED: { label: "Đã đặt lịch hẹn", tone: "success" },
  CANCEL_REQUESTED: { label: "Chờ xác nhận hủy", tone: "info" },
  DECLINED: { label: "Chủ trọ từ chối", tone: "danger" },
  CANCELLED: { label: "Đã hủy", tone: "neutral" },
};

export const DEPOSIT_STATUS: Record<DepositStatus, { label: string; tone: Tone }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "warning" },
  PAID: { label: "Đã thanh toán", tone: "info" },
  EXPIRED: { label: "Hết hạn giữ chỗ", tone: "neutral" },
  CANCELLED: { label: "Đã hủy", tone: "neutral" },
  REFUND_REQUESTED: { label: "Chờ xác nhận hoàn", tone: "warning" },
  REFUNDED: { label: "Hoàn thành công", tone: "success" },
  RELEASED: { label: "Đã giải ngân", tone: "success" },
  WITHDRAWN: { label: "Chủ trọ đã rút", tone: "success" },
};

export const WITHDRAWAL_STATUS: Record<WithdrawalStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "Chờ admin chuyển", tone: "warning" },
  COMPLETED: { label: "Đã chuyển", tone: "success" },
  FAILED: { label: "Bị từ chối", tone: "danger" },
};

export const REFUND_STATUS: Record<RefundStatus, { label: string; tone: Tone }> = {
  PENDING_ADMIN: { label: "Chờ admin xử lý", tone: "warning" },
  COMPLETED: { label: "Đã hoàn", tone: "success" },
  REJECTED: { label: "Bị từ chối", tone: "danger" },
  FAILED: { label: "Chuyển thất bại", tone: "danger" },
};

export const TX_TYPE: Record<WalletTxType, { label: string; sign: 1 | -1 }> = {
  DEPOSIT_IN: { label: "Tiền cọc vào ví", sign: 1 },
  LATE_PAYMENT_IN: { label: "Tiền cọc đến muộn", sign: 1 },
  WITHDRAW_OUT: { label: "Rút tiền cho chủ trọ", sign: -1 },
  REFUND_OUT: { label: "Hoàn tiền cho người thuê", sign: -1 },
};

export const vnd = (n: number) => `${n.toLocaleString("vi-VN")} đ`;
export const dt = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })
    : "—";
/** Mã ngắn để người dùng đối chiếu: 8 ký tự đầu của id */
export const shortId = (id: string) => id.slice(0, 8).toUpperCase();

/**
 * Lịch sử giao dịch theo góc nhìn người dùng (BE ghi sổ theo góc nhìn hệ thống).
 * sign: -1 bạn trả · 1 bạn nhận · 0 chỉ để theo dõi (tiền chưa về bạn).
 * Loại không có trong bảng của vai trò thì ẩn (vd. người thuê không cần thấy lệnh rút của chủ trọ).
 */
export type TxView = { label: string; desc: string; sign: 1 | -1 | 0 };

/** Hoàn cọc: người thuê nhận 70% (làm tròn xuống như BE), chủ trọ rút phần còn lại (~30%) */
export const refundShare = (amountVnd: number) => Math.floor((amountVnd * 70) / 100); // giống BE refundAmountVnd
export const ownerShareAfterRefund = (amountVnd: number) => amountVnd - refundShare(amountVnd);

export const TX_VIEW: Record<"tenant" | "landlord", Partial<Record<WalletTxType, TxView>>> = {
  tenant: {
    DEPOSIT_IN: { label: "Thanh toán tiền cọc", desc: "Chuyển khoản qua payOS", sign: -1 },
    LATE_PAYMENT_IN: { label: "Thanh toán sau khi hết giữ chỗ", desc: "Chuyển khoản qua payOS sau khi đã hết 10 phút giữ chỗ · admin sẽ liên hệ hoàn lại", sign: -1 },
    REFUND_OUT: { label: "Nhận tiền hoàn cọc", desc: "Admin đã chuyển 70% tiền cọc về tài khoản ngân hàng của bạn", sign: 1 },
  },
  landlord: {
    DEPOSIT_IN: { label: "Người thuê đặt cọc", desc: "Người thuê đã thanh toán qua payOS · bạn nhận tiền sau khi họ nhận phòng", sign: 0 },
    WITHDRAW_OUT: { label: "Nhận tiền cọc", desc: "Admin đã chuyển tiền cọc về tài khoản ngân hàng của bạn", sign: 1 },
    REFUND_OUT: { label: "Hoàn cọc cho người thuê", desc: "Người thuê hủy trong 48 giờ · được hoàn 70% tiền cọc", sign: 0 },
  },
};
