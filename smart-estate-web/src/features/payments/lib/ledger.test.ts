import { describe, expect, it } from "vitest";
import { buildLedger } from "@/features/payments/lib/ledger";
import { makeDeposit, makeRefund, makeWithdrawal } from "@/test/factories";

describe("buildLedger — sổ ví trung gian", () => {
  it("ghép tiền vào / ra theo thời gian, tính số dư và tổng", () => {
    const dep = makeDeposit({ id: "dep00001", amountVnd: 1_000_000, paidAt: "2026-11-01T08:00:00Z" });
    const refund = makeRefund({ depositId: "dep00001", amountVnd: 700_000, status: "COMPLETED", processedAt: "2026-11-02T08:00:00Z" });
    const wd = makeWithdrawal({ depositId: "dep00001", amountVnd: 300_000, status: "COMPLETED", processedAt: "2026-11-03T08:00:00Z" });
    const pending = makeWithdrawal({ id: "w2", status: "PENDING" });

    const { rows, totalIn, totalOut } = buildLedger([dep], [wd, pending], [refund]);

    expect(totalIn).toBe(1_000_000);
    expect(totalOut).toBe(1_000_000);
    // Mới nhất lên đầu; số dư cộng dồn theo thứ tự thời gian
    expect(rows.map((r) => r.balance)).toEqual([0, 300_000, 1_000_000]);
    expect(rows[0].label).toBe("Chuyển 30% còn lại cho chủ trọ (đơn đã hoàn)");
  });

  it("đơn chưa thanh toán không vào sổ", () => {
    const { rows } = buildLedger([makeDeposit({ paidAt: null, status: "PENDING_PAYMENT" })], [], []);
    expect(rows).toEqual([]);
  });
});
