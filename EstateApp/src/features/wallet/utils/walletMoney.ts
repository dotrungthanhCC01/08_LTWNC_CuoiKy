import type { Tone } from '../../../shared/components/StatusBadge';
import {
  WalletDeposit,
  WalletTxType,
  Withdrawal,
  WithdrawalStatus,
} from '../types/wallet.types';

// Tiền cọc của chủ trọ theo luồng rút tiền (giống web: smart-estate-web/src/features/landlord/lib/landlordMoney.ts).
// Tiền KHÔNG tự về chủ trọ: đơn được chốt → chủ trọ tạo lệnh rút → admin chuyển khoản tay + chứng từ.

// Chủ trọ còn lại sau khi người thuê được hoàn 70% (làm tròn xuống như BE)
export const shareAfterRefund = (amountVnd: number) => amountVnd - Math.floor((amountVnd * 70) / 100);

// Số tiền chủ trọ rút được từ 1 đơn
export const ownerShare = (d: WalletDeposit) =>
  d.status === 'REFUNDED'
    ? shareAfterRefund(d.amountVnd)
    : d.status === 'RELEASED' || d.status === 'WITHDRAWN'
      ? d.amountVnd
      : 0;

// Lệnh rút còn hiệu lực của đơn (bỏ lệnh bị từ chối: tạo lại được)
const activeByDeposit = (withdrawals: Withdrawal[]) =>
  new Map(withdrawals.filter(w => w.status !== 'FAILED').map(w => [w.depositId, w]));

// Đơn đang rút được: đã chốt / đã hoàn, chưa có lệnh rút còn hiệu lực
export const withdrawableDeposits = (deposits: WalletDeposit[], withdrawals: Withdrawal[]) => {
  const active = activeByDeposit(withdrawals);
  return deposits.filter(
    d => (d.status === 'RELEASED' || d.status === 'REFUNDED') && ownerShare(d) > 0 && !active.has(d.id),
  );
};

// Tổng hợp cho màn Ví:
//   ready           có thể rút (chưa tạo lệnh)
//   holding         chờ chốt (người thuê chưa nhận phòng, chưa hết hạn khiếu nại)
//   pendingOut      đã tạo lệnh, chờ admin chuyển
//   awaitingConfirm admin đã chuyển, chờ bạn bấm "Đã nhận tiền"
//   received        đã nhận về tài khoản
export const walletSummary = (deposits: WalletDeposit[], withdrawals: Withdrawal[]) => {
  const active = activeByDeposit(withdrawals);
  const m = { ready: 0, holding: 0, pendingOut: 0, awaitingConfirm: 0, received: 0 };
  for (const w of active.values()) {
    if (w.status === 'PENDING') m.pendingOut += w.amountVnd;
    else if (w.ownerConfirmedAt) m.received += w.amountVnd;
    else m.awaitingConfirm += w.amountVnd;
  }
  for (const d of deposits) {
    if (active.has(d.id)) continue;
    if (d.status === 'PAID' || d.status === 'REFUND_REQUESTED') m.holding += d.amountVnd;
    else if (d.status === 'RELEASED' || d.status === 'REFUNDED') m.ready += ownerShare(d);
  }
  return m;
};

// Giống WITHDRAWAL_STATUS của web: chờ admin = warning, đã chuyển = success, từ chối = danger
export const WITHDRAWAL_STATUS: Record<WithdrawalStatus, { label: string; tone: Tone }> = {
  PENDING: { label: 'Chờ admin chuyển', tone: 'warning' },
  COMPLETED: { label: 'Admin đã chuyển', tone: 'info' },
  FAILED: { label: 'Bị từ chối', tone: 'danger' },
};

// Giao dịch theo góc nhìn chủ trọ (BE ghi sổ theo góc nhìn hệ thống), giống TX_VIEW.landlord của web.
// sign: 1 = tiền về bạn, 0 = chỉ để theo dõi (tiền chưa về bạn / không phải của bạn)
export const TX_VIEW: Partial<Record<WalletTxType, { label: string; desc: string; sign: 0 | 1 }>> = {
  DEPOSIT_IN: { label: 'Người thuê đặt cọc', desc: 'Tiền vào ví trung gian, chờ chốt đơn', sign: 0 },
  WITHDRAW_OUT: { label: 'Nhận tiền cọc', desc: 'Admin đã chuyển về tài khoản của bạn', sign: 1 },
  REFUND_OUT: { label: 'Hoàn cọc cho người thuê', desc: 'Người thuê hủy trong 48 giờ, được hoàn 70%', sign: 0 },
};

export const formatVnd = (v: number) => `${v.toLocaleString('vi-VN')} đ`;
export const shortId = (id: string) => id.slice(0, 8).toUpperCase();

const pad = (n: number) => String(n).padStart(2, '0');
export const dayMonth = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};
export const dayTime = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const monthLabel = (iso: string) => {
  const d = new Date(iso);
  return `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`;
};
