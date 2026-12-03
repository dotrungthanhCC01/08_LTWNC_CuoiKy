"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2, LockKeyhole, RefreshCw } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { authHref } from "@/features/auth/context/AuthPromptContext";
import {
  notificationHref,
  useMarkNotificationsRead,
  useNotifications,
  type AppNotification,
} from "@/features/notifications/api/notifications.api";
import { ago, metaOf } from "@/features/notifications/lib/notificationMeta";
import { Pagination } from "@/features/rental/components/PaymentTable";
import { useTablePaging } from "@/hooks/useTablePaging";
import { TONE_CLS } from "@/features/rental/lib/labels";
import { cn } from "@/lib/utils";

const card = "rounded-xl bg-white dark:bg-[#151518] border border-zinc-200/70 dark:border-zinc-800 shadow-xs";

/** Trang Thông báo của người thuê (mục "Thông báo" trong nhóm Cá nhân ở sidebar) — API thật, tin mới đến qua WebSocket */
export const NotificationsPage = () => {
  const { user } = useAuth();
  const router = useRouter();
  const q = useNotifications(!!user);
  const mark = useMarkNotificationsRead();
  const [onlyUnread, setOnlyUnread] = useState(false);

  const all = q.data ?? [];
  const unread = all.filter((n) => !n.readAt);
  const list = onlyUnread ? unread : all;
  // 6 thông báo / trang: khung vừa chiều cao sidebar, không phải cuộn
  const p = useTablePaging(list, String(onlyUnread), 6);

  if (!user) {
    return (
      <div className={cn(card, "mx-auto mt-10 flex max-w-md flex-col items-center gap-3 px-6 py-12 text-center")}>
        <LockKeyhole className="h-7 w-7" />
        <p className="text-[15px] font-semibold">Đăng nhập để xem thông báo</p>
        <Link href={authHref("login", "/notifications")} className="h-10 rounded-full bg-zinc-900 px-5 text-[13px] font-semibold leading-10 text-white no-underline dark:bg-white dark:text-zinc-900">
          Đăng nhập
        </Link>
      </div>
    );
  }

  const open = (n: AppNotification) => {
    if (!n.readAt) mark.mutate([n.id]);
    router.push(notificationHref(n, user.role));
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 py-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] font-extrabold tracking-tight text-zinc-900 dark:text-white">Thông báo</h1>
          <p className="text-[13px] text-zinc-500 dark:text-zinc-400">Lịch xem nhà, đặt cọc, hoàn tiền và các cập nhật từ Smart Estate</p>
        </div>
        <button
          type="button"
          onClick={() => q.refetch()}
          className="flex h-10 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 text-[13px] font-semibold hover:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-white cursor-pointer"
        >
          <RefreshCw className={cn("h-4 w-4", q.isFetching && "animate-spin")} /> Làm mới
        </button>
      </div>

      <section className={cn(card, "p-5")}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {(["all", "unread"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setOnlyUnread(k === "unread")}
                className={cn(
                  "h-9 rounded-full px-4 text-[13px] font-semibold transition-colors cursor-pointer",
                  (k === "unread") === onlyUnread
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200",
                )}
              >
                {k === "all" ? "Tất cả" : `Chưa đọc${unread.length ? ` (${unread.length})` : ""}`}
              </button>
            ))}
          </div>
          {unread.length > 0 && (
            <button
              type="button"
              disabled={mark.isPending}
              onClick={() => mark.mutate(unread.map((n) => n.id))}
              className="flex items-center gap-1.5 text-[13px] font-semibold hover:underline disabled:opacity-50 cursor-pointer"
            >
              <CheckCheck className="h-4 w-4" /> Đánh dấu tất cả đã đọc
            </button>
          )}
        </div>

        {q.isLoading ? (
          <p className="flex items-center justify-center gap-2 py-16 text-[13px] text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Đang tải…
          </p>
        ) : q.isError ? (
          <p className="py-16 text-center text-[13px] text-zinc-500">
            Không tải được thông báo.{" "}
            <button type="button" onClick={() => q.refetch()} className="font-semibold underline cursor-pointer">
              Thử lại
            </button>
          </p>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800">
              <Bell className="h-6 w-6" />
            </span>
            <p className="text-[13px] text-zinc-500">{onlyUnread ? "Không có thông báo chưa đọc." : "Chưa có thông báo nào."}</p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
              {p.pageItems.map((n) => {
                const m = metaOf(n.type);
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => open(n)}
                      className={cn("flex w-full items-start gap-3 rounded-xl px-2 py-3.5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/40 cursor-pointer", !n.readAt && "bg-zinc-50/70 dark:bg-zinc-800/30")}
                    >
                      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", TONE_CLS[m.tone])}>
                        <m.icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-[13.5px] text-zinc-900 dark:text-white", n.readAt ? "font-medium" : "font-bold")}>{n.title}</span>
                        <span className="block text-[12.5px] leading-snug text-zinc-500 dark:text-zinc-400">{n.body}</span>
                        <span className="mt-1 block text-[11.5px] tabular-nums text-zinc-400">{ago(n.createdAt)}</span>
                      </span>
                      {!n.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-rose-500" title="Chưa đọc" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <Pagination p={p} total={list.length} unit="thông báo" />
          </>
        )}
      </section>
    </div>
  );
};
