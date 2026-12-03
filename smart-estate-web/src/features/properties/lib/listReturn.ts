"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Nhớ URL trang danh sách BĐS vừa xem (kèm bộ lọc + số trang), ví dụ `/properties?type=buy&page=2`,
 * để trang chi tiết quay lại đúng chỗ và menu vẫn sáng mục "Mua BĐS"/"Thuê BĐS".
 *
 * Zustand + persist(sessionStorage): state toàn cục dùng ở 3 nơi (trang danh sách ghi; trang chi tiết và sidebar đọc),
 * sống trong tab hiện tại giống bản cũ.
 */
interface ListReturnState {
  url: string | null;
  setUrl: (url: string) => void;
}

export const useListReturnStore = create<ListReturnState>()(
  persist(
    (set) => ({
      url: null,
      setUrl: (url) => set((s) => (s.url === url ? s : { url })),
    }),
    {
      name: "se:lastPropertyList",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ url: s.url }),
    },
  ),
);

export const rememberListUrl = (url: string) => useListReturnStore.getState().setUrl(url);

export const useLastListUrl = (): string | null => useListReturnStore((s) => s.url);

/** Nhãn cho breadcrumb theo URL danh sách */
export const listLabel = (url: string | null) => {
  const type = url ? new URLSearchParams(url.split("?")[1] ?? "").get("type") : null;
  return type === "buy" ? "Mua BĐS" : type === "rent" ? "Thuê BĐS" : "Bất động sản";
};
