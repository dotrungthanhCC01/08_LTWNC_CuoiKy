import { create } from "zustand";

/** Tối đa số BĐS được chọn để so sánh cùng lúc */
export const MAX_COMPARE = 3;

interface CompareState {
  ids: string[];
  /** Chọn / bỏ chọn; đã đủ MAX_COMPARE thì bỏ qua lựa chọn mới */
  toggle: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
}

/**
 * Zustand store: danh sách BĐS đang chọn để so sánh.
 * Nhiều component ở xa nhau cùng đọc/ghi (thẻ BĐS ở lưới / danh sách, thanh CompareBar) → để ở store thay vì
 * truyền props qua nhiều tầng. Các action là tham chiếu ổn định nên thẻ BĐS bọc React.memo không render lại thừa.
 */
export const useCompareStore = create<CompareState>((set) => ({
  ids: [],
  toggle: (id) =>
    set((s) => {
      if (s.ids.includes(id)) return { ids: s.ids.filter((i) => i !== id) };
      if (s.ids.length >= MAX_COMPARE) return s;
      return { ids: [...s.ids, id] };
    }),
  remove: (id) => set((s) => ({ ids: s.ids.filter((i) => i !== id) })),
  clear: () => set({ ids: [] }),
}));
