import { Banknote, Bell, CalendarDays, CheckCircle2, CircleAlert, Hand, ShieldAlert, Undo2, Wallet, Wrench, XCircle } from "lucide-react";
import { dt, type Tone } from "@/features/rental/lib/labels";

/** Icon + màu theo loại thông báo (bộ màu chung TONE_CLS) */
export const TYPE_META: Record<string, { icon: typeof Bell; tone: Tone }> = {
  WELCOME: { icon: Hand, tone: "info" },
  VIEWING_REQUESTED: { icon: CalendarDays, tone: "warning" },
  VIEWING_RESPONDED: { icon: CalendarDays, tone: "info" },
  VIEWING_CONFIRMED: { icon: CalendarDays, tone: "success" },
  VIEWING_CANCELLED: { icon: CalendarDays, tone: "neutral" },
  DEPOSIT_CREATED: { icon: Wallet, tone: "info" },
  DEPOSIT_PAID: { icon: Wallet, tone: "success" },
  DEPOSIT_HANDED_OVER: { icon: Wallet, tone: "info" },
  DEPOSIT_EXPIRED: { icon: Wallet, tone: "neutral" },
  DEPOSIT_CANCELLED: { icon: Wallet, tone: "neutral" },
  DEPOSIT_RELEASED: { icon: Banknote, tone: "success" },
  RELEASE_REMINDER: { icon: CircleAlert, tone: "warning" },
  REFUND_REQUESTED: { icon: Undo2, tone: "warning" },
  DEPOSIT_REFUNDED: { icon: Undo2, tone: "success" },
  REFUND_REJECTED: { icon: XCircle, tone: "danger" },
  LATE_PAYMENT: { icon: CircleAlert, tone: "warning" },
  WITHDRAWAL_REQUESTED: { icon: Banknote, tone: "warning" },
  WITHDRAWAL_COMPLETED: { icon: Banknote, tone: "success" },
  WITHDRAWAL_FAILED: { icon: XCircle, tone: "danger" },
  MAINTENANCE_CREATED: { icon: Wrench, tone: "warning" },
  MAINTENANCE_CONFIRMED: { icon: Wrench, tone: "info" },
  MAINTENANCE_COMPLETED: { icon: CheckCircle2, tone: "success" },
  MAINTENANCE_REPORTED: { icon: ShieldAlert, tone: "danger" },
  MAINTENANCE_RESOLVED: { icon: ShieldAlert, tone: "danger" },
};
export const metaOf = (type: string) => TYPE_META[type] ?? { icon: Bell, tone: "neutral" as Tone };

export const ago = (iso: string) => {
  const m = Math.floor((Date.now() - Date.parse(iso)) / 60_000);
  if (m < 1) return "vừa xong";
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  return dt(iso);
};
