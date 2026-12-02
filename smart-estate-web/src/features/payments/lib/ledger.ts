import type { RentalDeposit } from "@/features/rental/api/rental.api";
import type { RefundRequest, Withdrawal } from "@/features/payments/api/payments.api";
import { shortId } from "@/features/rental/lib/labels";

type LedgerRow = { id: string; at: string; sign: 1 | -1; amount: number; label: string; title: string; ref: string };

/** Sổ tiền vào / ra của ví trung gian, ghép từ dữ liệu thật: tiền cọc đã thanh toán, lệnh rút & hoàn đã hoàn tất */
export const buildLedger = (deposits: RentalDeposit[], withdrawals: Withdrawal[], refunds: RefundRequest[]) => {
  const title = new Map(deposits.map((d) => [d.id, d.listingTitle]));
  const refunded = new Set(refunds.filter((r) => r.status === "COMPLETED").map((r) => r.depositId));
  const rows: LedgerRow[] = [
    ...deposits
      .filter((d) => d.paidAt)
      .map((d) => ({ id: `in-${d.id}`, at: d.paidAt!, sign: 1 as const, amount: d.amountVnd, label: "Người thuê đặt cọc qua payOS", title: d.listingTitle, ref: `Đơn #${shortId(d.id)}` })),
    ...withdrawals
      .filter((w) => w.status === "COMPLETED" && w.processedAt)
      .map((w) => ({ id: `wd-${w.id}`, at: w.processedAt!, sign: -1 as const, amount: w.amountVnd, label: refunded.has(w.depositId) ? "Chuyển 30% còn lại cho chủ trọ (đơn đã hoàn)" : "Chuyển tiền cọc cho chủ trọ", title: title.get(w.depositId) ?? `Đơn #${shortId(w.depositId)}`, ref: `Lệnh rút #${shortId(w.id)}` })),
    ...refunds
      .filter((r) => r.status === "COMPLETED" && r.processedAt)
      .map((r) => ({ id: `rf-${r.id}`, at: r.processedAt!, sign: -1 as const, amount: r.amountVnd, label: "Hoàn 70% tiền cọc cho người thuê", title: title.get(r.depositId) ?? `Đơn #${shortId(r.depositId)}`, ref: `Lệnh hoàn #${shortId(r.id)}` })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  let bal = 0;
  const withBalance = rows.map((r) => ({ ...r, balance: (bal += r.sign * r.amount) }));
  const totalIn = rows.filter((r) => r.sign > 0).reduce((s, r) => s + r.amount, 0);
  const totalOut = rows.filter((r) => r.sign < 0).reduce((s, r) => s + r.amount, 0);
  return { rows: withBalance.reverse(), totalIn, totalOut };
};
