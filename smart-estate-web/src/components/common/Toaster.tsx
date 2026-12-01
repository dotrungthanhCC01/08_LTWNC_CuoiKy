"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CircleCheck, CircleX, Info, TriangleAlert, X } from "lucide-react";
import { dismissToast, toastStore, type ToastItem, type ToastTone } from "@/lib/toast";
import { cn } from "@/lib/utils";

/** Khối màu bên trái + màu icon theo loại (sáng / tối) */
const TONE: Record<ToastTone, { icon: typeof Info; block: string; iconCls: string }> = {
  warning: {
    icon: TriangleAlert,
    block: "bg-[#FDF3D3] dark:bg-[#4A3B12]",
    iconCls: "text-[#C99A06] dark:text-[#E8B923]",
  },
  info: {
    icon: Info,
    block: "bg-[#DCEEFC] dark:bg-[#1E3A4A]",
    iconCls: "text-[#2F7BD8] dark:text-[#4A90E2]",
  },
  error: {
    icon: CircleX,
    block: "bg-[#FDDCDC] dark:bg-[#4A1D17]",
    iconCls: "text-[#D93025] dark:text-[#E5482D]",
  },
  success: {
    icon: CircleCheck,
    block: "bg-[#DDF7E3] dark:bg-[#0F5A1E]",
    iconCls: "text-[#22A447] dark:text-[#3DDC5F]",
  },
};

/** Thời gian trượt ra (khớp duration-300) */
const EXIT_MS = 300;

const Toast = ({ t }: { t: ToastItem }) => {
  const [shown, setShown] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [paused, setPaused] = useState(false);
  const removed = useRef(false);
  const { icon: Icon, block, iconCls } = TONE[t.tone];

  /** Trượt sang phải rồi mới gỡ khỏi danh sách */
  const close = useCallback(() => {
    if (removed.current) return;
    removed.current = true;
    setLeaving(true);
    setTimeout(() => dismissToast(t.id), EXIT_MS);
  }, [t.id]);

  // Trượt vào từ bên phải
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Tự trôi ra sau `duration` (mặc định 5s); rê chuột vào thì dừng đếm. Nội dung đổi (toast trùng) thì đếm lại.
  useEffect(() => {
    if (!t.duration || paused || leaving) return;
    const id = setTimeout(close, t.duration);
    return () => clearTimeout(id);
  }, [t.duration, t.title, t.description, paused, leaving, close]);

  return (
    <div
      role={t.tone === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={cn(
        "pointer-events-auto flex w-[384px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl",
        "bg-white dark:bg-[#24222F] shadow-[0_8px_30px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.45)]",
        "transition-all duration-300 ease-out",
        shown && !leaving ? "translate-x-0 opacity-100" : "translate-x-[calc(100%+1.5rem)] opacity-0",
      )}
    >
      {/* Khối màu chứa icon */}
      <div className={cn("flex w-10 shrink-0 items-center justify-center", block)}>
        <Icon size={18} strokeWidth={2} className={iconCls} />
      </div>

      <div className="flex min-w-0 flex-1 items-start gap-3 py-3.5 pl-3.5 pr-3">
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-snug text-zinc-900 dark:text-white">{t.title}</p>
          {t.description && (
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">{t.description}</p>
          )}
          {t.action && (
            <button
              type="button"
              onClick={() => {
                t.action!.onClick();
                close();
              }}
              className="mt-2 inline-flex items-center rounded-lg bg-zinc-900 px-3 py-1.5 text-[12px] font-semibold text-white hover:opacity-90 dark:bg-white dark:text-zinc-950 cursor-pointer"
            >
              {t.action.label}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Đóng thông báo"
          className="mt-px shrink-0 rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-200 cursor-pointer"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
};

/** Vùng hiển thị toast (gắn một lần trong Providers), góc trên bên phải */
export const Toaster = () => {
  const items = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot, toastStore.getServerSnapshot);
  return (
    <div aria-live="polite" className="pointer-events-none fixed top-4 right-4 z-[1000] flex flex-col items-end gap-3">
      {items.map((t) => (
        <Toast key={t.id} t={t} />
      ))}
    </div>
  );
};
