import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Ghi nhớ đơn cọc vừa mở trang payOS, để trang /payment/return và /payment/cancel biết đang chờ đơn nào.
 * Zustand + persist(localStorage, không phải sessionStorage) vì link payOS mở ở tab mới.
 * Không tin tham số trên URL payOS trả về: trạng thái thật luôn lấy từ BE (GET /deposits/mine).
 */

/** Link payOS sống 10 phút; quá 1 giờ coi như cũ */
export const CHECKOUT_TTL_MS = 60 * 60 * 1000;

interface PendingCheckoutState {
  depositId: string | null;
  at: number;
  remember: (depositId: string, now?: number) => void;
}

export const usePendingCheckoutStore = create<PendingCheckoutState>()(
  persist(
    (set) => ({
      depositId: null,
      at: 0,
      remember: (depositId, now = Date.now()) => set({ depositId, at: now }),
    }),
    {
      name: "se:pendingCheckout",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ depositId: s.depositId, at: s.at }),
    },
  ),
);

export const rememberCheckout = (depositId: string) => usePendingCheckoutStore.getState().remember(depositId);

/** Mã đơn đang chờ thanh toán, `null` nếu chưa có hoặc đã quá hạn */
export const readCheckout = (now = Date.now()): string | null => {
  const { depositId, at } = usePendingCheckoutStore.getState();
  return depositId && now - at < CHECKOUT_TTL_MS ? depositId : null;
};
