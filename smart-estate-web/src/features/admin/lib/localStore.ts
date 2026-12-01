"use client";

import { useSyncExternalStore } from "react";

/**
 * Kho trạng thái nhỏ lưu ở localStorage, dùng chung giữa các trang admin (đổi ở trang này,
 * trang khác cập nhật ngay). Chỉ dùng cho DỮ LIỆU MẪU khi BE chưa có API.
 */
export const createLocalStore = <T,>(key: string, initial: () => T) => {
  let state: T | null = null;
  let serverState: T | null = null;
  const listeners = new Set<() => void>();

  const load = (): T => {
    if (state !== null) return state;
    try {
      const raw = localStorage.getItem(key);
      state = raw ? (JSON.parse(raw) as T) : initial();
    } catch {
      state = initial();
    }
    return state;
  };

  const get = () => (typeof window === "undefined" ? (serverState ??= initial()) : load());

  const set = (updater: (prev: T) => T) => {
    state = updater(load());
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // trình duyệt chặn lưu trữ → chỉ giữ trong bộ nhớ
    }
    listeners.forEach((l) => l());
  };

  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };

  const reset = () => set(() => initial());

  const useStore = () => useSyncExternalStore(subscribe, get, () => (serverState ??= initial()));

  return { get, set, reset, useStore };
};
