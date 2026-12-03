import { describe, expect, it } from "vitest";
import { landlordMoney } from "@/features/landlord/lib/landlordMoney";
import { makeDeposit, makeWithdrawal } from "@/test/factories";

describe("landlordMoney — tiền cọc của chủ trọ theo luồng rút tiền", () => {
  it("phân loại đúng: đang giữ, sẵn sàng rút, chờ admin chuyển, chờ xác nhận, đã nhận", () => {
    const deposits = [
      makeDeposit({ id: "hold", status: "PAID", amountVnd: 100 }),
      makeDeposit({ id: "rel", status: "RELEASED", amountVnd: 200 }),
      makeDeposit({ id: "ref", status: "REFUNDED", amountVnd: 1_000 }),
      makeDeposit({ id: "out", status: "RELEASED", amountVnd: 400 }),
      makeDeposit({ id: "done", status: "WITHDRAWN", amountVnd: 500 }),
      makeDeposit({ id: "wait", status: "WITHDRAWN", amountVnd: 600 }),
    ];
    const withdrawals = [
      makeWithdrawal({ depositId: "out", status: "PENDING", amountVnd: 400 }),
      makeWithdrawal({ depositId: "done", status: "COMPLETED", amountVnd: 500, ownerConfirmedAt: "2026-11-10T00:00:00Z" }),
      makeWithdrawal({ depositId: "wait", status: "COMPLETED", amountVnd: 600 }),
    ];

    expect(landlordMoney(deposits, withdrawals)).toEqual({
      holding: 100,
      ready: 200 + 300, // RELEASED + 30% của đơn đã hoàn
      pendingOut: 400,
      received: 500,
      awaitingConfirm: 600,
      notYet: 600 + 400 + 500 + 100,
    });
  });

  it("lệnh rút bị từ chối thì đơn quay lại trạng thái sẵn sàng rút", () => {
    const m = landlordMoney([makeDeposit({ id: "x", status: "RELEASED", amountVnd: 300 })], [makeWithdrawal({ depositId: "x", status: "FAILED" })]);
    expect(m.ready).toBe(300);
    expect(m.pendingOut).toBe(0);
  });
});
