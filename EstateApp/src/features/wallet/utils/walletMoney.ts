import type { Tone } from '../../../shared/components/StatusBadge';
import {
  WalletDeposit,
  Withdrawal,
  WithdrawalStatus,
} from '../types/wallet.types';

export const shareAfterRefund = (amountVnd: number) => amountVnd - Math.floor((amountVnd * 70) / 100);

export const ownerShare = (d: WalletDeposit) =>
  d.status === 'REFUNDED'
    ? shareAfterRefund(d.amountVnd)
    : d.status === 'RELEASED' || d.status === 'WITHDRAWN'
      ? d.amountVnd
      : 0;

const activeByDeposit = (withdrawals: Withdrawal[]) =>
  new Map(withdrawals.filter(w => w.status !== 'FAILED').map(w => [w.depositId, w]));

export const withdrawableDeposits = (deposits: WalletDeposit[], withdrawals: Withdrawal[]) => {
  const active = activeByDeposit(withdrawals);
  return deposits.filter(
    d => (d.status === 'RELEASED' || d.status === 'REFUNDED') && ownerShare(d) > 0 && !active.has(d.id),
  );
};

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

export const WITHDRAWAL_STATUS: Record<WithdrawalStatus, { label: string; tone: Tone }> = {
  PENDING: { label: 'Chờ admin chuyển', tone: 'warning' },
  COMPLETED: { label: 'Admin đã chuyển', tone: 'info' },
  FAILED: { label: 'Bị từ chối', tone: 'danger' },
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
