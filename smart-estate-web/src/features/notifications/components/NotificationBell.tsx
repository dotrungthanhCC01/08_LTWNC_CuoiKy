"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { ago, metaOf } from "@/features/notifications/lib/notificationMeta";
import { useAuth } from "@/features/auth/context/AuthContext";
import {
  notificationHref,
  useMarkNotificationsRead,
  useNotifications,
  useNotificationSocket,
  type AppNotification,
} from "@/features/notifications/api/notifications.api";
import { TONE_CLS } from "@/features/rental/lib/labels";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const toasted = new Set<string>();


/**
 * Chuông thông báo (API thật + WebSocket). `variant`:
 * - "console": khu chủ trọ / quản trị (nút tròn bg-secondary)
 * - "home": web người thuê (nút đen như thanh tìm kiếm)
 */
export const NotificationBell = ({ variant }: { variant: "console" | "home" }) => {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const q = useNotifications(!!user);
  const mark = useMarkNotificationsRead();

  const onNew = useCallback((n: AppNotification) => {
    // Nhiều chuông trên cùng trang (thanh tìm kiếm + sidebar) → mỗi thông báo chỉ một toast
    if (toasted.has(n.id)) return;
    toasted.add(n.id);
    toast.info(n.title, { description: n.body });
  }, []);
  useNotificationSocket(!!user, onNew);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  if (!user) return null;
  const all = q.data ?? [];
  const unread = all.filter((n) => !n.readAt);
  const list = onlyUnread ? unread : all;

  const go = (n: AppNotification) => {
    if (!n.readAt) mark.mutate([n.id]);
    setOpen(false);
    router.push(notificationHref(n, user.role));
  };

  const toggle = () => setOpen((v) => !v);

  const badge = unread.length > 0 && (
    <span className="absolute -right-0.5 -top-0.5 min-w-5 h-5 rounded-full bg-rose-500 px-1 text-[10.5px] font-bold leading-5 text-white tabular-nums text-center">
      {unread.length > 9 ? "9+" : unread.length}
    </span>
  );

  return (
    <div ref={ref} className="relative">
        <button
          type="button"
          aria-label="Thông báo"
          title="Thông báo"
          onClick={toggle}
          className={cn(
            "relative flex items-center justify-center rounded-full transition-colors cursor-pointer",
            variant === "console"
              ? "w-11 h-11 bg-secondary hover:bg-accent text-foreground"
              : "w-10.5 h-10.5 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border border-zinc-800 dark:border-white/20 shadow-md",
          )}
        >
          <Bell className="w-[18px] h-[18px]" />
          {badge}
        </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] max-sm:fixed max-sm:inset-x-3 max-sm:top-16 max-sm:w-auto max-sm:max-w-none z-[60] w-[380px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xl animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <p className="text-[14px] font-semibold">Thông báo</p>
            <div className="flex items-center gap-1">
              {(["all", "unread"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setOnlyUnread(k === "unread")}
                  className={cn(
                    "h-7 rounded-full px-2.5 text-[11.5px] font-medium cursor-pointer",
                    (k === "unread") === onlyUnread ? "bg-primary text-primary-foreground" : "hover:bg-secondary",
                  )}
                >
                  {k === "all" ? "Tất cả" : `Chưa đọc${unread.length ? ` (${unread.length})` : ""}`}
                </button>
              ))}
            </div>
          </div>

          {q.isLoading ? (
            <p className="flex items-center justify-center gap-2 px-4 py-10 text-[13px] text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải…
            </p>
          ) : q.isError ? (
            <p className="px-4 py-10 text-center text-[13px] text-muted-foreground">
              Không tải được thông báo.{" "}
              <button type="button" onClick={() => q.refetch()} className="font-semibold underline cursor-pointer">
                Thử lại
              </button>
            </p>
          ) : list.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] text-muted-foreground">{onlyUnread ? "Không có thông báo chưa đọc." : "Chưa có thông báo nào."}</p>
          ) : (
            <ul className="max-h-[420px] divide-y divide-border overflow-y-auto">
              {list.map((n) => {
                const m = metaOf(n.type);
                return (
                  <li key={n.id}>
                    <button type="button" onClick={() => go(n)} className={cn("flex w-full gap-3 px-4 py-3 text-left hover:bg-secondary/60 cursor-pointer", !n.readAt && "bg-secondary/40")}>
                      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", TONE_CLS[m.tone])}>
                        <m.icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-[13px]", n.readAt ? "font-medium" : "font-semibold")}>{n.title}</span>
                        <span className="block text-[12px] leading-snug text-muted-foreground line-clamp-2">{n.body}</span>
                        <span className="mt-0.5 block text-[11px] tabular-nums text-muted-foreground">{ago(n.createdAt)}</span>
                      </span>
                      {!n.readAt && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-500" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {unread.length > 0 && (
            <div className="border-t border-border px-4 py-2.5">
              <button
                type="button"
                disabled={mark.isPending}
                onClick={() => mark.mutate(unread.map((n) => n.id))}
                className="flex items-center gap-1.5 text-[12.5px] font-semibold hover:underline disabled:opacity-50 cursor-pointer"
              >
                <CheckCheck className="h-4 w-4" /> Đánh dấu tất cả đã đọc
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
