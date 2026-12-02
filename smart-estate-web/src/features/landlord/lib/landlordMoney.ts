import type { RentalDeposit } from "@/features/rental/api/rental.api";
import type { Withdrawal } from "@/features/payments/api/payments.api";
import { ownerShareAfterRefund } from "@/features/rental/lib/labels";

/**
 * Tiền cọc của chủ trọ theo luồng rút tiền (dữ liệu thật: đơn đặt cọc + lệnh rút):
 * - received: admin đã chuyển kèm bill VÀ chủ trọ đã bấm "Đã nhận được tiền"
 * - awaitingConfirm: admin đã chuyển, chủ trọ chưa xác nhận
 * - pendingOut: đã tạo lệnh rút, chờ admin chuyển
 * - ready: đã giải ngân / còn phần sau hoàn 70%, chưa tạo lệnh rút
 * - holding: chờ giải ngân (người thuê chưa nhận phòng, chưa đủ 3 ngày)
 */
export const landlordMoney = (deposits: RentalDeposit[], withdrawals: Withdrawal[]) => {
  const active = new Map(withdrawals.filter((w) => w.status !== "FAILED").map((w) => [w.depositId, w]));
  const m = { received: 0, awaitingConfirm: 0, pendingOut: 0, ready: 0, holding: 0 };
  for (const w of active.values()) {
    if (w.status !== "COMPLETED") m.pendingOut += w.amountVnd;
    else if (w.ownerConfirmedAt) m.received += w.amountVnd;
    else m.awaitingConfirm += w.amountVnd;
  }
  for (const d of deposits) {
    if (active.has(d.id)) continue;
    if (d.status === "PAID" || d.status === "REFUND_REQUESTED") m.holding += d.amountVnd;
    else if (d.status === "RELEASED") m.ready += d.amountVnd;
    else if (d.status === "REFUNDED") m.ready += ownerShareAfterRefund(d.amountVnd);
  }
  return { ...m, notYet: m.awaitingConfirm + m.pendingOut + m.ready + m.holding };
};
