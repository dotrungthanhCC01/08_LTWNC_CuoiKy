import type { Tone } from '../../../shared/components/StatusBadge';
import { COLORS } from '../../../shared/theme/colors';
import {
  Deposit,
  DepositStatus,
  DepositWithdrawal,
} from '../types/landlord.types';

// Cách gọi theo góc nhìn chủ trọ (giống bản thiết kế "Đơn & tiền"):
//   Chờ chốt  = người thuê đã trả cọc, chưa nhận phòng / chưa hết hạn khiếu nại
//   Đã chốt   = đơn được chốt, hết quyền hoàn (tiền VẪN ở ví trung gian, chưa về chủ trọ)
//   Đã chi    = admin đã chuyển khoản cho chủ trọ
//   Đã hoàn   = người thuê hủy trong 48 giờ, được hoàn 70% → chủ trọ còn 30%
// Không viết "tự giải ngân": tiền chỉ về khi chủ trọ tạo lệnh rút và admin chuyển khoản tay.

export type DepositFilter = 'ALL' | 'WAITING' | 'CLOSED' | 'PAID_OUT' | 'REFUNDED';

export const FILTERS: { key: DepositFilter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'WAITING', label: 'Chờ chốt' },
  { key: 'CLOSED', label: 'Đã chốt' },
  { key: 'PAID_OUT', label: 'Đã chi' },
  { key: 'REFUNDED', label: 'Khách hủy' },
];

const FILTER_OF: Record<DepositStatus, DepositFilter | null> = {
  PAID: 'WAITING',
  REFUND_REQUESTED: 'WAITING',
  RELEASED: 'CLOSED',
  WITHDRAWN: 'PAID_OUT',
  REFUNDED: 'REFUNDED',
  // Đơn chưa trả tiền / hết hạn / hủy: chỉ hiện ở "Tất cả"
  PENDING_PAYMENT: null,
  EXPIRED: null,
  CANCELLED: null,
};

export const matchFilter = (d: Deposit, f: DepositFilter) =>
  f === 'ALL' || FILTER_OF[d.status] === f;

// Nhãn + tone trạng thái (tone theo bộ màu chung của web: warning = cần làm, info = chờ bên khác...)
export const STATUS_META: Record<DepositStatus, { label: string; tone: Tone }> = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', tone: 'neutral' },
  PAID: { label: 'Chờ chốt', tone: 'info' },
  REFUND_REQUESTED: { label: 'Xin hoàn cọc', tone: 'warning' },
  RELEASED: { label: 'Đã chốt', tone: 'success' },
  WITHDRAWN: { label: 'Đã chi', tone: 'success' },
  REFUNDED: { label: 'Người thuê hủy cọc', tone: 'neutral' },
  EXPIRED: { label: 'Hết hạn giữ chỗ', tone: 'neutral' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
};

// Màu chấm ở dòng thời gian
export const TIMELINE_DONE = COLORS.foreground;
export const TIMELINE_PAST = COLORS.chart3;

export const formatVnd = (v: number) => `${v.toLocaleString('vi-VN')} đ`;
export const formatShort = (v: number) => v.toLocaleString('vi-VN');

const pad = (n: number) => String(n).padStart(2, '0');
// "12/12 10:04"
export const dateTime = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
// "13/12"
export const dayMonth = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};

// Mã ngắn để đối chiếu với web / admin: 8 ký tự đầu của id (giống web)
export const shortId = (id: string) => id.slice(0, 8).toUpperCase();

// Chủ trọ được nhận bao nhiêu từ đơn này: chốt → 100%, hoàn → phần còn lại sau khi hoàn 70% (làm tròn như BE)
export const ownerShare = (d: Deposit) => {
  if (d.status === 'REFUNDED') return d.amountVnd - Math.floor((d.amountVnd * 70) / 100);
  if (d.status === 'RELEASED' || d.status === 'WITHDRAWN') return d.amountVnd;
  return 0;
};

// Lệnh rút còn hiệu lực của đơn (bỏ lệnh bị từ chối: chủ trọ tạo lại được)
export const activeWithdrawalOf = (d: Deposit, withdrawals: DepositWithdrawal[]) =>
  withdrawals.find(w => w.depositId === d.id && w.status !== 'FAILED');

// Đơn đang có thể tạo lệnh rút: đã chốt / đã hoàn, chưa có lệnh rút còn hiệu lực
export const canWithdraw = (d: Deposit, withdrawals: DepositWithdrawal[]) =>
  (d.status === 'RELEASED' || d.status === 'REFUNDED') &&
  ownerShare(d) > 0 &&
  !activeWithdrawalOf(d, withdrawals);

// Dòng phụ dưới trạng thái: "còn 2 ngày" tới khi chốt, "Chờ admin chuyển"...
export const statusHint = (d: Deposit, withdrawals: DepositWithdrawal[]) => {
  if (d.status === 'PAID' && d.autoReleaseAt) {
    const days = Math.ceil((Date.parse(d.autoReleaseAt) - Date.now()) / 86_400_000);
    return days > 0 ? `còn ${days} ngày` : 'sắp chốt';
  }
  if (d.status === 'PAID' && d.moveOutRequestedAt) return 'người thuê muốn trả phòng';
  const w = activeWithdrawalOf(d, withdrawals);
  if (w?.status === 'PENDING') return 'chờ admin chuyển';
  if (w?.status === 'COMPLETED' && !w.ownerConfirmedAt) return 'admin đã chuyển';
  if (canWithdraw(d, withdrawals)) return 'có thể rút';
  return '';
};

// Các mốc của đơn để vẽ dòng thời gian ở màn chi tiết
export type TimelineStep = { label: string; at: string | null };

export const timelineOf = (d: Deposit, w?: DepositWithdrawal): TimelineStep[] => {
  const steps: TimelineStep[] = [
    { label: 'Người thuê đã thanh toán', at: d.paidAt },
    { label: 'Admin xác nhận đã nhận tiền cọc', at: d.adminConfirmedAt },
  ];
  if (d.status === 'REFUND_REQUESTED' || d.status === 'REFUNDED') {
    steps.push({ label: 'Người thuê hủy, được hoàn 70%', at: d.refundedAt });
  } else {
    steps.push({
      label: d.releaseTrigger === 'AUTO' ? 'Hết hạn khiếu nại, đơn được chốt' : 'Người thuê đã nhận phòng',
      at: d.releasedAt,
    });
  }
  steps.push({ label: 'Bạn tạo lệnh rút', at: w?.createdAt ?? null });
  steps.push({ label: 'Admin chuyển tiền cho bạn', at: d.withdrawnAt });
  if (d.moveOutRequestedAt || d.movedOutAt) {
    steps.push({ label: 'Người thuê trả phòng', at: d.movedOutAt });
  }
  return steps;
};
