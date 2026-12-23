import { CircleCheck, CircleX, Clock, Hourglass, House, LucideIcon, RotateCcw, TimerOff, Undo2 } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { Deposit, DepositStatus, Refund } from '../types/deposits.types';

type StatusStyle = { label: string; color: string; bg: string; icon: LucideIcon };

export const DEPOSIT_STATUS_LABEL: Record<DepositStatus, StatusStyle> = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', color: COLORS.warning, bg: '#FEF3C7', icon: Clock },
  PAID: { label: 'Chờ nhận phòng', color: '#2563EB', bg: '#DBEAFE', icon: CircleCheck },
  EXPIRED: { label: 'Hết hạn', color: COLORS.muted, bg: COLORS.secondary, icon: TimerOff },
  CANCELLED: { label: 'Đã hủy', color: COLORS.destructive, bg: '#FEE2E2', icon: CircleX },
  REFUND_REQUESTED: { label: 'Chờ hoàn cọc', color: COLORS.warning, bg: '#FEF3C7', icon: RotateCcw },
  REFUNDED: { label: 'Đã hoàn cọc', color: COLORS.muted, bg: COLORS.secondary, icon: Undo2 },
  RELEASED: { label: 'Đã nhận phòng', color: COLORS.success, bg: '#DCFCE7', icon: House },
  WITHDRAWN: { label: 'Đã nhận phòng', color: COLORS.success, bg: '#DCFCE7', icon: House },
};

const HOLD_MS = 10 * 60 * 1000;

export const isOverduePending = (d: Pick<Deposit, 'status' | 'expiresAt' | 'createdAt'>) => {
  if (d.status !== 'PENDING_PAYMENT') return false;
  const deadline = d.expiresAt ? Date.parse(d.expiresAt) : Date.parse(d.createdAt) + HOLD_MS;
  return Date.now() > deadline;
};

const OVERDUE_STYLE: StatusStyle = {
  label: 'Chờ xác nhận',
  color: COLORS.warning,
  bg: '#FEF3C7',
  icon: Hourglass,
};

const REFUND_UNCONFIRMED_STYLE: StatusStyle = {
  label: 'Chờ bạn xác nhận',
  color: COLORS.warning,
  bg: '#FEF3C7',
  icon: Undo2,
};

export const latestRefundOf = (refunds: Refund[] | null | undefined, depositId: string) =>
  refunds
    ?.filter(r => r.depositId === depositId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

export const isRefundUnconfirmed = (d: Pick<Deposit, 'status'>, refund?: Refund) =>
  d.status === 'REFUNDED' && !!refund && refund.status === 'COMPLETED' && !refund.tenantConfirmedAt;

export const depositStatusOf = (d: Pick<Deposit, 'status' | 'expiresAt' | 'createdAt'>, refund?: Refund): StatusStyle =>
  isOverduePending(d) ? OVERDUE_STYLE : isRefundUnconfirmed(d, refund) ? REFUND_UNCONFIRMED_STYLE : DEPOSIT_STATUS_LABEL[d.status];

export const OVERDUE_NOTE =
  'Đã hết 10 phút giữ chỗ nhưng hệ thống chưa nhận được xác nhận thanh toán. Nếu bạn đã chuyển tiền, đơn sẽ tự chuyển sang "Chờ nhận phòng" khi cổng thanh toán báo về; chưa chuyển thì đơn sẽ tự hết hạn. Cần hỗ trợ, nhắn cho bộ phận hỗ trợ trong mục Tin nhắn.';
