// Trạng thái đơn đặt cọc → chữ + màu + icon để hiện nhãn (danh sách giao dịch, chi tiết đơn)
import { CircleCheck, CircleX, Clock, House, LucideIcon, RotateCcw, TimerOff, Undo2, Wallet } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { DepositStatus } from '../types/deposits.types';

type StatusStyle = { label: string; color: string; bg: string; icon: LucideIcon };

export const DEPOSIT_STATUS_LABEL: Record<DepositStatus, StatusStyle> = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', color: COLORS.warning, bg: '#FEF3C7', icon: Clock },
  PAID: { label: 'Đã cọc', color: COLORS.success, bg: '#DCFCE7', icon: CircleCheck },
  EXPIRED: { label: 'Hết hạn', color: COLORS.muted, bg: COLORS.secondary, icon: TimerOff },
  CANCELLED: { label: 'Đã hủy', color: COLORS.destructive, bg: '#FEE2E2', icon: CircleX },
  REFUND_REQUESTED: { label: 'Chờ hoàn cọc', color: COLORS.warning, bg: '#FEF3C7', icon: RotateCcw },
  REFUNDED: { label: 'Đã hoàn cọc', color: COLORS.muted, bg: COLORS.secondary, icon: Undo2 },
  RELEASED: { label: 'Đã nhận phòng', color: COLORS.success, bg: '#DCFCE7', icon: House },
  WITHDRAWN: { label: 'Hoàn tất', color: COLORS.success, bg: '#DCFCE7', icon: Wallet },
};
