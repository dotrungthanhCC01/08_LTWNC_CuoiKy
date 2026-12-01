"use client";

import { useMemo, useState } from "react";
import { Search, ChevronLeft, ChevronRight, AlertCircle, RefreshCw, Copy, Check, Lock, LockOpen, Loader2 } from "lucide-react";
import { useAllUsers, useUserLock, type BeRole } from "@/features/admin/api/admin.api";
import type { BackendUser } from "@/features/auth/api/auth.api";
import type { AccountStatus } from "@/features/auth/types/auth.types";
import { Avatar, Empty, LiveBadge, PageHeader, Tabs, btnDanger, btnGhost, fmtDate, labelCls, panel } from "@/features/admin/components/AdminUi";
import { Dialog } from "@/components/ui/dialog";
import { getErrorMessage } from "@/lib/axios";
import { toast, toastError } from "@/lib/toast";
import { cn } from "@/lib/utils";

type Kind = "TENANT" | "LANDLORD";
const PAGE_SIZE = 10;
const DAY = 86_400_000;

const KIND_LABEL: Record<Kind, string> = { TENANT: "Khách thuê", LANDLORD: "Chủ trọ" };

const STATUS_META: Record<AccountStatus, { label: string; cls: string }> = {
  ACTIVE: { label: "Hoạt động", cls: "bg-[#DFE8DA] text-[#3E5638] dark:bg-[#1F2A1C] dark:text-[#B7CCAD]" },
  PENDING_VERIFICATION: { label: "Chờ xác minh", cls: "bg-[#F0E5CE] text-[#765A22] dark:bg-[#352C1A] dark:text-[#DCC28E]" },
  LOCKED: { label: "Đã khóa", cls: "bg-[#F1DDD5] text-[#86402F] dark:bg-[#38221C] dark:text-[#E3AE9F]" },
};

const QUICK_REASONS = ["Nghi ngờ lừa đảo", "Đăng tin giả / sai sự thật", "Spam, quấy rối người dùng khác", "Theo yêu cầu của chủ tài khoản"];

/** Hộp thoại khóa (bắt buộc lý do, ≤ 500 ký tự) hoặc xác nhận mở khóa */
const LockDialog = ({ user, onClose }: { user: BackendUser; onClose: () => void }) => {
  const mutate = useUserLock();
  const locking = user.status !== "LOCKED";
  const [reason, setReason] = useState("");

  const submit = () => {
    const r = reason.trim();
    if (locking && !r) return void toast.error("Thiếu lý do khóa", { description: "Nhập lý do khóa tài khoản." });
    mutate.mutate(
      { id: user.id, action: locking ? "lock" : "unlock", reason: locking ? r : undefined },
      {
        onSuccess: (u) => {
          toast.success(locking ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản", { description: u.fullName });
          onClose();
        },
        onError: (e) => toastError(e, locking ? "Không khóa được tài khoản" : "Không mở khóa được tài khoản"),
      },
    );
  };

  return (
    <div>
      <div className="border-b border-border px-6 py-5">
        <h2 className="text-[17px] font-semibold">{locking ? "Khóa tài khoản" : "Mở khóa tài khoản"}</h2>
        <p className="mt-1 text-[12.5px] text-muted-foreground">
          <b>{user.fullName}</b> · {user.email}
        </p>
      </div>
      <div className="space-y-4 px-6 py-5">
        {locking ? (
          <>
            <p className="rounded-xl bg-secondary px-3.5 py-2.5 text-[12.5px] text-muted-foreground">
              Người dùng sẽ bị đăng xuất khỏi mọi thiết bị và không thể đăng nhập cho tới khi được mở khóa.
            </p>
            <div>
              <p className={labelCls}>Lý do thường gặp</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setReason(r);
                    }}
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-[12px] hover:border-foreground/40 cursor-pointer"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={cn(labelCls, "flex justify-between")}>
                Lý do khóa * <span className="tabular-nums">{reason.length}/500</span>
              </label>
              <textarea
                autoFocus
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                }}
                placeholder="VD: Nhiều người thuê báo cáo tin đăng giả, yêu cầu đặt cọc ngoài hệ thống."
                className="w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-[13.5px] outline-none focus:border-foreground"
              />
            </div>
          </>
        ) : (
          <p className="text-[13px] text-muted-foreground">
            Tài khoản sẽ hoạt động trở lại (hoặc về trạng thái chờ xác minh nếu email chưa được xác minh).
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
        <button type="button" onClick={onClose} className={btnGhost}>
          Hủy
        </button>
        <button type="button" onClick={submit} disabled={mutate.isPending} className={locking ? btnDanger : btnGhost + " bg-secondary"}>
          {mutate.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : locking ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
          {locking ? "Khóa tài khoản" : "Mở khóa"}
        </button>
      </div>
    </div>
  );
};

/** Quản lý người dùng: GET /admin/users?role=TENANT|LANDLORD (API thật) */
export const AdminUsersPage = () => {
  const [kind, setKind] = useState<Kind>("TENANT");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [copied, setCopied] = useState<string | null>(null);
  const [lockTarget, setLockTarget] = useState<BackendUser | null>(null);
  const [now] = useState(() => Date.now());

  const tenants = useAllUsers("TENANT" satisfies BeRole);
  const landlords = useAllUsers("LANDLORD" satisfies BeRole);
  const current = kind === "TENANT" ? tenants : landlords;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...(current.data ?? [])]
      .filter((u) => !s || u.fullName.toLowerCase().includes(s) || u.email.toLowerCase().includes(s))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [current.data, q]);

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const rows = list.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  const stat = (data: { createdAt: string }[] = []) => ({
    total: data.length,
    recent: data.filter((u) => now - Date.parse(u.createdAt) < 30 * DAY).length,
  });
  const t = stat(tenants.data);
  const l = stat(landlords.data);

  const switchKind = (k: Kind) => {
    setKind(k);
    setPage(1);
    setQ("");
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Quản lý người dùng" desc="Khách thuê và chủ trọ đã đăng ký trên hệ thống" actions={<LiveBadge />} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Khách thuê", value: t.total, sub: `+${t.recent} trong 30 ngày` },
          { label: "Chủ trọ", value: l.total, sub: `+${l.recent} trong 30 ngày` },
          { label: "Tổng người dùng", value: t.total + l.total, sub: "Không tính nhân viên" },
          { label: "Tỷ lệ khách / chủ trọ", value: l.total ? (t.total / l.total).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) : "—", sub: "Khách trên mỗi chủ trọ" },
        ].map((s) => (
          <div key={s.label} className={cn(panel, "px-5 py-4")}>
            <p className="text-[12px] text-muted-foreground">{s.label}</p>
            <p className="mt-2 text-[28px] leading-none tracking-tight tabular-nums">{s.value}</p>
            <p className="mt-2 text-[11.5px] text-muted-foreground">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<Kind>
          value={kind}
          onChange={switchKind}
          items={[
            { key: "TENANT", label: "Khách thuê", count: t.total },
            { key: "LANDLORD", label: "Chủ trọ", count: l.total },
          ]}
        />
        <label className="flex h-10 w-full items-center gap-2 rounded-full bg-card px-4 sm:w-72">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder={`Tìm ${KIND_LABEL[kind].toLowerCase()} theo tên, email`}
            className="w-full bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>

      {current.isError ? (
        <div className={cn(panel, "flex flex-col items-center gap-3 py-14 text-center")}>
          <AlertCircle className="h-7 w-7 text-[#86402F]" />
          <p className="text-[13px]">{getErrorMessage(current.error)}</p>
          <button onClick={() => current.refetch()} className="flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground cursor-pointer">
            <RefreshCw className="h-4 w-4" /> Thử lại
          </button>
        </div>
      ) : current.isLoading ? (
        <div className={cn(panel, "space-y-2 p-4")}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-secondary" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <Empty>Không tìm thấy {KIND_LABEL[kind].toLowerCase()} nào.</Empty>
      ) : (
        <div className={cn(panel, "overflow-hidden")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[13px]">
              <thead>
                <tr className="text-left text-[11.5px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3.5 font-medium">{KIND_LABEL[kind]}</th>
                  <th className="px-5 py-3.5 font-medium">Email</th>
                  <th className="px-5 py-3.5 font-medium">Điện thoại</th>
                  <th className="px-5 py-3.5 font-medium">Trạng thái</th>
                  <th className="px-5 py-3.5 font-medium">Ngày tham gia</th>
                  <th className="px-5 py-3.5 font-medium">Mã tài khoản</th>
                  <th className="px-5 py-3.5 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => {
                  const isNew = now - Date.parse(u.createdAt) < 7 * DAY;
                  return (
                    <tr key={u.id} className="border-t border-border/70 hover:bg-background/60">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={u.fullName} />
                          <span className="font-medium">{u.fullName}</span>
                          {isNew && <span className="rounded-full bg-[#DFE8DA] px-2 py-0.5 text-[10.5px] font-semibold text-[#3E5638] dark:bg-[#1F2A1C] dark:text-[#B7CCAD]">Mới</span>}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{u.email}</td>
                      <td className="px-5 py-3 tabular-nums text-muted-foreground">{u.phone ?? "—"}</td>
                      <td className="px-5 py-3">
                        {u.status && (
                          <span className={cn("whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold", STATUS_META[u.status].cls)}>
                            {STATUS_META[u.status].label}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 tabular-nums">{fmtDate(u.createdAt)}</td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          title="Sao chép mã"
                          onClick={() => {
                            navigator.clipboard?.writeText(u.id);
                            setCopied(u.id);
                            setTimeout(() => setCopied(null), 1200);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[11.5px] text-muted-foreground hover:bg-secondary cursor-pointer"
                        >
                          {u.id.slice(0, 8)}…
                          {copied === u.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setLockTarget(u)}
                          className={cn(
                            "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors cursor-pointer",
                            u.status === "LOCKED"
                              ? "bg-secondary hover:bg-secondary/70"
                              : "text-[#86402F] hover:bg-[#F1DDD5] dark:text-[#E3AE9F] dark:hover:bg-[#38221C]",
                          )}
                        >
                          {u.status === "LOCKED" ? <LockOpen className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                          {u.status === "LOCKED" ? "Mở khóa" : "Khóa"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-border/70 px-5 py-3 text-[12px] text-muted-foreground">
            <span>
              {(cur - 1) * PAGE_SIZE + 1}–{Math.min(cur * PAGE_SIZE, list.length)} / {list.length}
            </span>
            <div className="flex items-center gap-1">
              <button disabled={cur <= 1} onClick={() => setPage(cur - 1)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-40 cursor-pointer" aria-label="Trang trước">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 tabular-nums">
                {cur}/{pages}
              </span>
              <button disabled={cur >= pages} onClick={() => setPage(cur + 1)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-40 cursor-pointer" aria-label="Trang sau">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={!!lockTarget} onOpenChange={(o) => !o && setLockTarget(null)} className="max-w-lg">
        {lockTarget && <LockDialog user={lockTarget} onClose={() => setLockTarget(null)} />}
      </Dialog>
    </div>
  );
};
