import { describe, expect, it } from "vitest";
import { CHECKOUT_TTL_MS, readCheckout, rememberCheckout, usePendingCheckoutStore } from "@/features/deposits/lib/pendingCheckout";

describe("pendingCheckout (Zustand persist)", () => {
  it("nhớ đơn cọc vừa mở payOS và lưu xuống localStorage cho tab khác đọc", () => {
    rememberCheckout("dep-1");
    expect(readCheckout()).toBe("dep-1");
    const saved = JSON.parse(localStorage.getItem("se:pendingCheckout") ?? "{}");
    expect(saved.state.depositId).toBe("dep-1");
  });

  it("quá hạn 1 giờ thì coi như không còn đơn chờ", () => {
    usePendingCheckoutStore.getState().remember("dep-2", 1_000);
    expect(readCheckout(1_000 + CHECKOUT_TTL_MS - 1)).toBe("dep-2");
    expect(readCheckout(1_000 + CHECKOUT_TTL_MS)).toBeNull();
  });
});
