"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Bell, Banknote, Undo2, XCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useMyDeposits } from "@/features/rental/api/rental.api";
import { useMyWithdrawals } from "@/features/payments/api/payments.api";
import { dt, vnd } from "@/features/rental/lib/labels";
import { cn } from "@/lib/utils";

/**
 * Thông báo của chủ trọ, dựng từ dữ liệu thật (đơn đặt cọc + lệnh rút) vì service notification của BE chưa có.
 * Tự tải lại mỗi 30 giây; "đã đọc" = thời điểm mở chuông gần nhất (lưu ở trình duyệt).
 */
const SEEN_KEY = "se:landlordNotifSeenAt";
const POLL_MS = 30_000;

type Notif = { id: string; at: string; title: string; body: string; icon: typeof Bell; tone: "action" | "ok" | "warn" | "info" };

const seenListeners = new Set<() => void>();
const readSeen = () => {
  try {
    return Number(localStorage.getItem(SEEN_KEY) ?? 0);
  } catch {
    return 0;
  }
};
const markSeen = () => {
  try {
    localStorage.setItem(SEEN_KEY, String(Date.now()));
  } catch {
    /* bỏ qua */
  }
  seenListeners.forEach((l) => l());
};
const subscribeSeen = (l: () => void) => {
  seenListeners.add(l);
  return () => seenListeners.delete(l);
};

const TONE = {
  action: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  ok: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  warn: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  info: "bg-secondary text-foreground",
};

export const LandlordNotifications = () => {
  const qc = useQueryClient();
  const deposits = useMyDeposits();
  const withdrawals = useMyWithdrawals();
  const seenAt = useSyncExternalStore(subscribeSeen, readSeen, () => Number.MAX_SAFE_INTEGER);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Tự tải lại để thấy đơn admin vừa xác nhận, người thuê vừa nhận phòng…
  useEffect(() => {
    const t = setInterval(() => {
      qc.invalidateQueries({ queryKey: ["rental", "deposits"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
    }, POLL_MS);
    return () => clearInterval(t);
  }, [qc]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const ws = withdrawals.data ?? [];
  const activeW = new Set(ws.filter((w) => w.status !== "FAILED").map((w) => w.depositId));
  const titleOf = new Map((deposits.data ?? []).map((d) => [d.id, d.listingTitle]));

  const items: Notif[] = [
    ...(deposits.data ?? []).flatMap((d): Notif[] => {
      const out: Notif[] = [];
      if (d.status === "REFUND_REQUESTED")
        out.push({ id: `rr-${d.id}`, at: d.createdAt, title: "Người thuê yêu cầu hoàn cọc", body: d.listingTitle, icon: Undo2, tone: "warn" });
      if ((d.status === "RELEASED" || d.status === "REFUNDED") && !activeW.has(d.id))
        out.push({
          id: `rel-${d.id}`,
          at: d.releasedAt ?? d.refundedAt ?? d.createdAt,
          title: "Bạn có thể rút tiền",
          body: `${d.listingTitle} · ${d.releaseTrigger === "AUTO" ? "tự giải ngân sau 3 ngày" : d.status === "REFUNDED" ? "phần còn lại sau hoàn 70%" : "người thuê đã nhận phòng"}`,
          icon: Banknote,
          tone: "ok",
        });
      return out;
    }),
    ...ws.flatMap((w): Notif[] =>
      w.status === "COMPLETED" && w.processedAt
        ? [
            w.ownerConfirmedAt
              ? { id: `wd-${w.id}`, at: w.ownerConfirmedAt, title: "Đã nhận tiền cọc", body: `${vnd(w.amountVnd)} · ${titleOf.get(w.depositId) ?? "đơn đặt cọc"}`, icon: Banknote, tone: "info" as const }
              : { id: `wc-${w.id}`, at: w.processedAt, title: "Admin đã chuyển tiền — xem bill và xác nhận", body: `${vnd(w.amountVnd)} · ${titleOf.get(w.depositId) ?? "đơn đặt cọc"}`, icon: Banknote, tone: "action" as const },
          ]
        : w.status === "FAILED" && w.processedAt
          ? [{ id: `wf-${w.id}`, at: w.processedAt, title: "Chuyển tiền thất bại", body: w.reason ?? "Kiểm tra lại tài khoản nhận tiền", icon: XCircle, tone: "warn" }]
          : [],
    ),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const unread = items.filter((n) => Date.parse(n.at) > seenAt).length;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Thông báo"
        title="Thông báo"
        onClick={() => {
          setOpen((v) => !v);
          markSeen();
        }}
        className="relative w-11 h-11 rounded-full bg-secondary hover:bg-accent text-foreground flex items-center justify-center transition-colors cursor-pointer"
      >
        <Bell className="w-[18px] h-[18px]" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-5 h-5 rounded-full bg-rose-500 px-1 text-[10.5px] font-bold leading-5 text-white tabular-nums">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-[52px] z-50 w-[360px] overflow-hidden rounded-2xl border border-border bg-card shadow-xl animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-[14px] font-semibold">Thông báo</p>
            <span className="text-[11.5px] text-muted-foreground">Tự cập nhật mỗi 30 giây</span>
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] text-muted-foreground">Chưa có thông báo nào.</p>
          ) : (
            <ul className="max-h-[420px] divide-y divide-border overflow-y-auto">
              {items.slice(0, 20).map((n) => (
                <li key={n.id}>
                  <Link
                    href="/landlord/deposits"
                    onClick={() => setOpen(false)}
                    className="flex gap-3 px-4 py-3 no-underline hover:bg-background"
                  >
                    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", TONE[n.tone])}>
                      <n.icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-foreground">{n.title}</span>
                      <span className="block truncate text-[12px] text-muted-foreground">{n.body}</span>
                      <span className="block text-[11px] tabular-nums text-muted-foreground">{dt(n.at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
