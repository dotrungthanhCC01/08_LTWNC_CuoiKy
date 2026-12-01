"use client";

import { useSyncExternalStore } from "react";

/**
 * Nhớ URL trang danh sách BĐS vừa xem (kèm bộ lọc + số trang), ví dụ `/properties?type=buy&page=2`,
 * để trang chi tiết quay lại đúng chỗ và menu vẫn sáng mục "Mua BĐS"/"Thuê BĐS".
 * Lưu trong sessionStorage nên chỉ sống trong tab hiện tại.
 */
const KEY = "se:lastPropertyListUrl";
const listeners = new Set<() => void>();

export const rememberListUrl = (url: string) => {
  try {
    if (sessionStorage.getItem(KEY) === url) return;
    sessionStorage.setItem(KEY, url);
  } catch {
    return;
  }
  listeners.forEach((l) => l());
};

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

const read = () => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export const useLastListUrl = (): string | null => useSyncExternalStore(subscribe, read, () => null);

/** Nhãn cho breadcrumb theo URL danh sách */
export const listLabel = (url: string | null) => {
  const type = url ? new URLSearchParams(url.split("?")[1] ?? "").get("type") : null;
  return type === "buy" ? "Mua BĐS" : type === "rent" ? "Thuê BĐS" : "Bất động sản";
};
