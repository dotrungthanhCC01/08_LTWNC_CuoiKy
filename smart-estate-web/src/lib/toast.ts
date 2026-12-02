/**
 * Toast nhẹ, không phụ thuộc thư viện: gọi `toast.error("...")` ở bất kỳ đâu (kể cả ngoài component),
 * <Toaster /> (components/common/Toaster.tsx, gắn trong Providers) hiển thị ở góc trên bên phải.
 */
import { getErrorParts } from "./axios";

export type ToastTone = "error" | "success" | "warning" | "info";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
  action?: ToastAction;
  /** ms; 0 = không tự ẩn */
  duration: number;
}

type Options = { description?: string; action?: ToastAction; duration?: number; id?: number };

/** Mọi toast tự trôi ra sau 5 giây (rê chuột vào thì dừng đếm) */
const DEFAULT_DURATION: Record<ToastTone, number> = { error: 5000, warning: 5000, success: 5000, info: 5000 };

let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const toastStore = {
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  getSnapshot: () => items,
  getServerSnapshot: () => [] as ToastItem[],
};

export const dismissToast = (id: number) => {
  items = items.filter((t) => t.id !== id);
  emit();
};

const push = (tone: ToastTone, title: string, opts: Options = {}) => {
  // Cùng nội dung đang hiện thì thay thế (bấm gửi nhiều lần không bị chồng toast)
  const dup = items.find((t) => t.tone === tone && t.title === title && t.description === opts.description);
  const id = opts.id ?? dup?.id ?? ++seq;
  const item: ToastItem = {
    id,
    tone,
    title,
    description: opts.description,
    action: opts.action,
    duration: opts.duration ?? DEFAULT_DURATION[tone],
  };
  items = [...items.filter((t) => t.id !== id), item].slice(-4);
  emit();
  return id;
};

/** Toast lỗi từ exception (ApiError của axios hoặc Error thường) */
export const toastError = (err: unknown, fallbackTitle?: string) => {
  const { title, description } = getErrorParts(err);
  return push("error", fallbackTitle && !description ? fallbackTitle : title, {
    description: fallbackTitle && !description ? title : description,
  });
};

export const toast = {
  error: (title: string, opts?: Options) => push("error", title, opts),
  success: (title: string, opts?: Options) => push("success", title, opts),
  warning: (title: string, opts?: Options) => push("warning", title, opts),
  info: (title: string, opts?: Options) => push("info", title, opts),
  dismiss: dismissToast,
};
