import {
  Banknote,
  Bell,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Hand,
  LucideIcon,
  ShieldAlert,
  Undo2,
  Wallet,
  Wrench,
  XCircle,
} from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { AppNotification } from '../types/notifications.types';

// Icon + màu theo loại thông báo (giống web: smart-estate-web/src/features/notifications/lib/notificationMeta.ts)
type Tone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

const TYPE_META: Record<string, { icon: LucideIcon; tone: Tone }> = {
  WELCOME: { icon: Hand, tone: 'info' },
  VIEWING_REQUESTED: { icon: CalendarDays, tone: 'warning' },
  VIEWING_RESPONDED: { icon: CalendarDays, tone: 'info' },
  VIEWING_CONFIRMED: { icon: CalendarDays, tone: 'success' },
  VIEWING_CANCELLED: { icon: CalendarDays, tone: 'neutral' },
  DEPOSIT_CREATED: { icon: Wallet, tone: 'info' },
  DEPOSIT_PAID: { icon: Wallet, tone: 'success' },
  DEPOSIT_HANDED_OVER: { icon: Wallet, tone: 'info' },
  DEPOSIT_EXPIRED: { icon: Wallet, tone: 'neutral' },
  DEPOSIT_CANCELLED: { icon: Wallet, tone: 'neutral' },
  DEPOSIT_RELEASED: { icon: Banknote, tone: 'success' },
  RELEASE_REMINDER: { icon: CircleAlert, tone: 'warning' },
  REFUND_REQUESTED: { icon: Undo2, tone: 'warning' },
  DEPOSIT_REFUNDED: { icon: Undo2, tone: 'success' },
  REFUND_REJECTED: { icon: XCircle, tone: 'danger' },
  LATE_PAYMENT: { icon: CircleAlert, tone: 'warning' },
  WITHDRAWAL_REQUESTED: { icon: Banknote, tone: 'warning' },
  WITHDRAWAL_COMPLETED: { icon: Banknote, tone: 'success' },
  WITHDRAWAL_FAILED: { icon: XCircle, tone: 'danger' },
  MAINTENANCE_CREATED: { icon: Wrench, tone: 'warning' },
  MAINTENANCE_CONFIRMED: { icon: Wrench, tone: 'info' },
  MAINTENANCE_COMPLETED: { icon: CheckCircle2, tone: 'success' },
  MAINTENANCE_REPORTED: { icon: ShieldAlert, tone: 'danger' },
  MAINTENANCE_RESOLVED: { icon: ShieldAlert, tone: 'danger' },
};

// Nền ô icon + màu icon theo tone
const TONE_STYLE: Record<Tone, { bg: string; color: string }> = {
  info: { bg: 'bg-secondary', color: COLORS.foreground },
  success: { bg: 'bg-green-50', color: COLORS.success },
  warning: { bg: 'bg-amber-50', color: COLORS.warning },
  danger: { bg: 'bg-red-50', color: COLORS.error },
  neutral: { bg: 'bg-secondary', color: COLORS.mutedForeground },
};

export const metaOf = (type: string) => {
  const { icon, tone } = TYPE_META[type] ?? { icon: Bell, tone: 'neutral' as Tone };
  return { icon, ...TONE_STYLE[tone] };
};

const pad = (n: number) => String(n).padStart(2, '0');
const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

// Giờ trên thẻ ở danh sách: nhóm "Hôm qua" đã ghi ngày rồi nên chỉ hiện "19:20"
export const listTime = (iso: string) => {
  const d = new Date(iso);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameDay(d, yesterday)) return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return timeAgo(iso);
};

// "vừa xong", "5 phút trước", "3 giờ trước", "Hôm qua · 19:20", "10/12 · 09:15"
export const timeAgo = (iso: string) => {
  const d = new Date(iso);
  const minutes = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (minutes < 1) return 'vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 24 * 60 && isSameDay(d, new Date())) {
    return `${Math.floor(minutes / 60)} giờ trước`;
  }
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameDay(d, yesterday)) return `Hôm qua · ${time}`;
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} · ${time}`;
};

// Chia 3 nhóm: "Hôm nay" / "Hôm qua" / "Trước đó" (nhóm rỗng thì bỏ)
export const groupByDay = (items: AppNotification[]) => {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const dayOf = (n: AppNotification) => new Date(n.createdAt);
  const groups = [
    { title: 'Hôm nay', data: items.filter(n => isSameDay(dayOf(n), today)) },
    { title: 'Hôm qua', data: items.filter(n => isSameDay(dayOf(n), yesterday)) },
    {
      title: 'Trước đó',
      data: items.filter(
        n => !isSameDay(dayOf(n), today) && !isSameDay(dayOf(n), yesterday),
      ),
    },
  ];
  return groups.filter(g => g.data.length > 0);
};

// Màn cần mở khi bấm thông báo, theo deepLink của BE và vai trò người xem.
// null = app chưa có màn tương ứng (lịch xem phòng, bảo trì...) → mở màn Chi tiết thông báo.
export type NotificationTarget = { name: string; params?: Record<string, string> };

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

export const targetOf = (
  n: AppNotification,
  role: string | undefined,
): NotificationTarget | null => {
  const link = n.data?.deepLink ?? '';
  const idIn = (key: string) => n.data?.[key] || link.match(UUID)?.[0];

  if (role === 'LANDLORD') {
    if (link.startsWith('/deposits')) {
      const id = idIn('depositId');
      return id ? { name: 'OrderDetail', params: { id } } : { name: 'LandlordTabs', params: { screen: 'OrdersTab' } };
    }
    if (link.startsWith('/withdrawals')) return { name: 'WithdrawalHistory' };
    if (link.startsWith('/listings')) {
      const id = idIn('listingId');
      return id ? { name: 'PropertyManagementDetail', params: { id } } : null;
    }
    return null;
  }

  // Người thuê
  if (link.startsWith('/deposits')) return { name: 'Transactions' };
  if (link.startsWith('/listings')) {
    const id = idIn('listingId');
    return id ? { name: 'PropertyDetail', params: { id } } : null;
  }
  return null;
};
