import type { Tone } from '../../../shared/components/StatusBadge';
import { COLORS } from '../../../shared/theme/colors';
import {
  Deposit,
  DepositStatus,
  DepositWithdrawal,
} from '../types/landlord.types';

export type DepositFilter = 'ALL' | 'WAITING' | 'CLOSED' | 'PAID_OUT' | 'REFUNDED';

export const FILTERS: { key: DepositFilter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'WAITING', label: 'Chờ giải ngân' },
  { key: 'CLOSED', label: 'Đã giải ngân' },
  { key: 'PAID_OUT', label: 'Đã nhận tiền' },
  { key: 'REFUNDED', label: 'Đã hoàn khách' },
];

const FILTER_OF: Record<DepositStatus, DepositFilter | null> = {
  PAID: 'WAITING',
  REFUND_REQUESTED: 'WAITING',
  RELEASED: 'CLOSED',
  WITHDRAWN: 'PAID_OUT',
  REFUNDED: 'REFUNDED',
  PENDING_PAYMENT: null,
  EXPIRED: null,
  CANCELLED: null,
};

export const matchFilter = (d: Deposit, f: DepositFilter) =>
  f === 'ALL' || FILTER_OF[d.status] === f;

export const STATUS_META: Record<DepositStatus, { label: string; tone: Tone }> = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', tone: 'neutral' },
  PAID: { label: 'Chờ giải ngân', tone: 'info' },
  REFUND_REQUESTED: { label: 'Khách yêu cầu hoàn 70%', tone: 'warning' },
  RELEASED: { label: 'Đã giải ngân · rút được', tone: 'warning' },
  WITHDRAWN: { label: 'Đã nhận tiền', tone: 'success' },
  REFUNDED: { label: 'Đã hoàn khách · rút 30%', tone: 'warning' },
  EXPIRED: { label: 'Hết hạn giữ chỗ', tone: 'neutral' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
};

export const TIMELINE_PAST = COLORS.chart3;

export const formatVnd = (v: number) => `${v.toLocaleString('vi-VN')} đ`;

const pad = (n: number) => String(n).padStart(2, '0');
export const dateTime = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const dayMonth = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};

export const shortId = (id: string) => id.slice(0, 8).toUpperCase();

export const ownerShare = (d: Deposit) => {
  if (d.status === 'REFUNDED') return d.amountVnd - Math.floor((d.amountVnd * 70) / 100);
  if (d.status === 'RELEASED' || d.status === 'WITHDRAWN') return d.amountVnd;
  return 0;
};

export const activeWithdrawalOf = (d: Deposit, withdrawals: DepositWithdrawal[]) =>
  withdrawals.find(w => w.depositId === d.id && w.status !== 'FAILED');

export const failedWithdrawalOf = (d: Deposit, withdrawals: DepositWithdrawal[]) =>
  activeWithdrawalOf(d, withdrawals)
    ? undefined
    : withdrawals
        .filter(w => w.depositId === d.id && w.status === 'FAILED')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

export const canWithdraw = (d: Deposit, withdrawals: DepositWithdrawal[]) =>
  (d.status === 'RELEASED' || d.status === 'REFUNDED') &&
  ownerShare(d) > 0 &&
  !activeWithdrawalOf(d, withdrawals);

export const statusMetaOf = (d: Deposit, withdrawals: DepositWithdrawal[]): { label: string; tone: Tone } => {
  const w = activeWithdrawalOf(d, withdrawals);
  if (w && (d.status === 'RELEASED' || d.status === 'REFUNDED')) {
    const part = d.status === 'REFUNDED' ? ' 30%' : '';
    if (w.status === 'PENDING') return { label: `Đã yêu cầu rút${part} · chờ admin chuyển`, tone: 'info' };
    if (!w.ownerConfirmedAt) return { label: `Admin đã chuyển${part} · chờ bạn xác nhận`, tone: 'warning' };
    return { label: part ? 'Đã nhận 30%' : 'Đã nhận tiền', tone: 'success' };
  }
  if ((d.status === 'RELEASED' || d.status === 'REFUNDED') && failedWithdrawalOf(d, withdrawals)) {
    return { label: 'Lệnh rút bị từ chối', tone: 'danger' };
  }
  return STATUS_META[d.status];
};

export const statusHint = (d: Deposit, withdrawals: DepositWithdrawal[]) => {
  if (d.status === 'PAID' && d.autoReleaseAt) {
    const days = Math.ceil((Date.parse(d.autoReleaseAt) - Date.now()) / 86_400_000);
    return days > 0 ? `còn ${days} ngày` : 'sắp giải ngân';
  }
  if (d.status === 'PAID' && d.moveOutRequestedAt) return 'người thuê muốn trả phòng';
  if (canWithdraw(d, withdrawals)) return failedWithdrawalOf(d, withdrawals) ? 'tạo lại lệnh rút' : 'có thể rút';
  return '';
};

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
      label: d.releaseTrigger === 'AUTO' ? 'Hết hạn khiếu nại, tự động giải ngân' : 'Người thuê đã nhận phòng',
      at: d.releasedAt,
    });
  }
  steps.push({ label: 'Bạn tạo lệnh rút', at: w?.createdAt ?? null });
  steps.push({ label: 'Admin chuyển tiền cho bạn', at: d.withdrawnAt });
  steps.push({ label: 'Bạn xác nhận đã nhận tiền', at: w?.ownerConfirmedAt ?? null });
  if (d.moveOutRequestedAt || d.movedOutAt) {
    steps.push({ label: 'Người thuê trả phòng', at: d.movedOutAt });
  }
  return steps;
};
