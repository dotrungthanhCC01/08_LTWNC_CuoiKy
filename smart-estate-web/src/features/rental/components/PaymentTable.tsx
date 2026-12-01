"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Inbox,
  Loader2,
  Search,
  Banknote,
  CheckCircle2,
  Circle,
  XCircle,
  Undo2,
  FileText,
} from "lucide-react";
import { CustomSelect } from "@/components/ui/select";
import { toast, toastError } from "@/lib/toast";
import { ApiError } from "@/lib/axios";
import {
  useAcknowledgeDeposit,
  useAdminDeposits,
  useConfirmMoveIn,
  useHandOverDeposit,
  useMyDeposits,
  useRequestRefund,
  type DepositStatus,
  type RentalDeposit,
} from "@/features/rental/api/rental.api";
import {
  useConfirmWithdrawalReceived,
  useCreateWithdrawal,
  useMyTransactions,
  useMyWithdrawals,
  type WalletTxType,
  type Withdrawal,
} from "@/features/payments/api/payments.api";
import { ReceiptViewer } from "@/features/payments/components/ReceiptViewer";
import { TX_VIEW, dt, shortId, vnd } from "@/features/rental/lib/labels";
import { ConfirmDialog } from "@/features/rental/components/RentalUi";
import { cn } from "@/lib/utils";
import { rememberCheckout } from "@/features/deposits/lib/pendingCheckout";
import { useBankAccount } from "@/features/user/api/bank-account.api";

// ─── Trạng thái đơn (đúng 8 trạng thái API rental) ───────────────────────────
const STATUS: Record<DepositStatus, { label: string; className: string; dot: string }> = {
  PENDING_PAYMENT: { label: "Đang giữ chỗ", className: "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900", dot: "bg-amber-400" },
  PAID: { label: "Đã thanh toán", className: "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100", dot: "bg-sky-500" },
  RELEASED: { label: "Đã giải ngân", className: "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100", dot: "bg-emerald-500" },
  WITHDRAWN: { label: "Chủ trọ đã nhận tiền", className: "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100", dot: "bg-emerald-600" },
  REFUND_REQUESTED: { label: "Chờ xác nhận hoàn", className: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300", dot: "bg-amber-500" },
  REFUNDED: { label: "Hoàn thành công", className: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300", dot: "bg-emerald-500" },
  EXPIRED: {
    label: "Hết hạn giữ chỗ",
    className: "border border-dashed border-zinc-300 text-zinc-400 dark:border-zinc-600 dark:text-zinc-500",
    dot: "bg-zinc-300 dark:bg-zinc-600",
  },
  CANCELLED: {
    // BE không có thao tác "hủy" cho người dùng: CANCELLED chỉ do hệ thống đặt khi không tạo được link payOS
    label: "Lỗi tạo thanh toán",
    className: "border border-dashed border-zinc-300 text-zinc-400 dark:border-zinc-600 dark:text-zinc-500",
    dot: "bg-zinc-300 dark:bg-zinc-600",
  },
};

const DEPOSIT_TAB_STATUSES: DepositStatus[] = ["PENDING_PAYMENT", "PAID", "RELEASED", "WITHDRAWN", "EXPIRED", "CANCELLED"];
const REFUND_TAB_STATUSES: DepositStatus[] = ["REFUND_REQUESTED", "REFUNDED"];
// Theo đúng thứ tự luồng: giữ chỗ → đã thanh toán → giải ngân → chủ trọ rút; nhánh hoàn tiền; nhánh hết hạn / lỗi
const ALL_STATUSES: DepositStatus[] = [
  "PENDING_PAYMENT",
  "PAID",
  "RELEASED",
  "WITHDRAWN",
  "REFUND_REQUESTED",
  "REFUNDED",
  "EXPIRED",
  "CANCELLED",
];

const PAGE_SIZE_OPTIONS = [
  { value: "7", label: "7 dòng / trang" },
  { value: "10", label: "10 dòng / trang" },
];

type Role = "tenant" | "landlord" | "admin";

/**
 * Người thuê trả tiền vào VÍ TRUNG GIAN của hệ thống (admin giữ), không trả thẳng cho chủ trọ.
 * RELEASED ("giải ngân" theo BE) = tiền vẫn ở ví hệ thống nhưng đã thuộc về chủ trọ, người thuê hết quyền hoàn.
 * WITHDRAWN = admin đã chuyển cho chủ trọ — việc giữa chủ trọ và admin, người thuê không cần thấy
 * → với người thuê: gộp RELEASED + WITHDRAWN thành "Hoàn tất".
 */
const viewStatus = (s: DepositStatus, role: Role): DepositStatus => (role === "tenant" && s === "WITHDRAWN" ? "RELEASED" : s);
// PAID = tiền ở ví trung gian, còn quyền hoàn 48 giờ; RELEASED = đã nhận phòng (hoặc tự động sau 3 ngày), hết quyền hoàn
const TENANT_LABEL: Partial<Record<DepositStatus, string>> = {
  PAID: "Chờ nhận phòng",
  RELEASED: "Đã nhận phòng",
};
/** Đơn PAID: admin xác nhận đã nhận tiền → chờ giải ngân */
const paidLabel = (d: RentalDeposit, role: Role) => {
  if (role === "landlord") return "Chờ giải ngân";
  if (role === "admin") return !d.adminConfirmedAt ? "Chờ xác nhận tiền" : "Chờ giải ngân";
  return null;
};
const LANDLORD_LABEL: Partial<Record<DepositStatus, string>> = { RELEASED: "Đã giải ngân · rút được", WITHDRAWN: "Đã nhận tiền" };
const labelOf = (s: DepositStatus, role: Role, d?: RentalDeposit) =>
  (s === "PAID" && d && paidLabel(d, role)) ||
  (role === "tenant" && TENANT_LABEL[s]) ||
  (role === "landlord" && LANDLORD_LABEL[s]) ||
  STATUS[s].label;

const StatusPill = ({ status: raw, role, d }: { status: DepositStatus; role: Role; d?: RentalDeposit }) => {
  const status = viewStatus(raw, role);
  const s = { ...STATUS[status], label: labelOf(status, role, d) };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-semibold whitespace-nowrap ${s.className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
};

const remaining = (iso: string | null | undefined) => {
  if (!iso) return null;
  const ms = Date.parse(iso) - Date.now();
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3_600_000);
  return h >= 24 ? `${Math.floor(h / 24)} ngày ${h % 24} giờ` : h >= 1 ? `${h} giờ` : `${Math.ceil(ms / 60_000)} phút`;
};

/** Đồng hồ chạy mỗi giây */
const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
};

const countdown = (ms: number) => {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(sec / 86_400);
  const hh = String(Math.floor((sec % 86_400) / 3600)).padStart(2, "0");
  const mm = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");
  return `${d ? `${d} ngày ` : ""}${hh}:${mm}:${ss}`;
};

/**
 * Cột "Thao tác" của chủ trọ: chỉ có Yêu cầu rút tiền.
 * Chưa giải ngân → ẩn nút, đếm ngược tới lúc tự giải ngân (hoặc người thuê bấm Đã nhận phòng, bấm Làm mới để thấy nút).
 */
const WithdrawCell = ({
  d,
  withdrawal,
  onWithdraw,
}: {
  d: RentalDeposit;
  withdrawal?: Withdrawal;
  onWithdraw: () => void;
}) => {
  const now = useNow();
  if (withdrawal) return <WithdrawalStatusCell w={withdrawal} title={d.listingTitle} />;
  if (d.status === "RELEASED" || d.status === "REFUNDED")
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onWithdraw();
        }}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-[12px] font-semibold text-white hover:bg-emerald-700 cursor-pointer"
      >
        <Banknote className="h-3.5 w-3.5" /> Yêu cầu rút tiền
      </button>
    );
  if (d.status === "PAID") {
    const left = d.autoReleaseAt ? Date.parse(d.autoReleaseAt) - now : 0;
    return left > 0 ? (
      <span className="flex flex-col text-[11.5px] leading-tight text-zinc-500" title="Hoặc sớm hơn khi người thuê bấm Đã nhận phòng — bấm Làm mới để cập nhật">
        <span>Rút được sau</span>
        <span className="font-mono font-semibold tabular-nums text-zinc-900 dark:text-white">{countdown(left)}</span>
      </span>
    ) : (
      <span className="text-[11.5px] text-zinc-500">Đang tự giải ngân · bấm Làm mới</span>
    );
  }
  return <span className="text-[12px] text-zinc-300 dark:text-zinc-600">—</span>;
};

/**
 * Lệnh rút của chủ trọ: chờ admin chuyển → admin đã chuyển kèm bill (xem bill, bấm Đã nhận được tiền) → đã nhận.
 * Chỉ khi chủ trọ xác nhận, khoản này mới tính là "đã nhận về tài khoản" ở trang tổng quan.
 */
const WithdrawalStatusCell = ({ w, title }: { w: Withdrawal; title: string }) => {
  const [open, setOpen] = useState(false);
  const confirm = useConfirmWithdrawalReceived();
  const done = async () => {
    try {
      await confirm.mutateAsync(w.id);
      toast.success("Đã xác nhận nhận tiền", { description: `${vnd(w.amountVnd)} · ${title}` });
      setOpen(false);
    } catch (err) {
      toastError(err, "Không xác nhận được");
    }
  };
  const viewer = w.receiptUrl && (
    <ReceiptViewer
      url={w.receiptUrl}
      title={`${title} · ${vnd(w.amountVnd)} · chuyển lúc ${dt(w.processedAt)}`}
      open={open}
      onOpenChange={setOpen}
      footer={
        w.ownerConfirmedAt ? (
          <span className="text-[12.5px] text-muted-foreground">Bạn đã xác nhận nhận tiền lúc {dt(w.ownerConfirmedAt)}</span>
        ) : (
          <>
            <span className="mr-auto text-[12px] text-muted-foreground">Kiểm tra tài khoản ngân hàng đã nhận {vnd(w.amountVnd)}</span>
            <button
              type="button"
              disabled={confirm.isPending}
              onClick={done}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-[13px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              {confirm.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Đã nhận được tiền
            </button>
          </>
        )
      }
    />
  );

  // Chặn click lan lên dòng (kể cả từ hộp thoại render qua portal)
  return (
    <span onClick={(e) => e.stopPropagation()} className="inline-flex flex-col items-start gap-1">
      {w.status === "PENDING" ? (
        <span className="text-[12px] font-medium text-zinc-500">Đã yêu cầu rút · chờ admin chuyển</span>
      ) : w.ownerConfirmedAt ? (
        <>
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" /> Đã nhận tiền
          </span>
          {w.receiptUrl && (
            <button type="button" onClick={() => setOpen(true)} className="text-[11.5px] text-zinc-500 underline underline-offset-2 hover:text-zinc-900 dark:hover:text-white cursor-pointer">
              Xem bill
            </button>
          )}
        </>
      ) : (
        <button
          type="button"
          onClick={() => (w.receiptUrl ? setOpen(true) : done())}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-500 px-3 text-[12px] font-semibold text-white hover:bg-amber-600 cursor-pointer"
        >
          <FileText className="h-3.5 w-3.5" /> Admin đã chuyển · xem bill
        </button>
      )}
      {viewer}
    </span>
  );
};

// ─── Khung chung: bộ lọc + bảng + trống + phân trang ─────────────────────────
function useTablePaging<T>(items: T[], resetKey: string) {
  const [pageSize, setPageSize] = useState(7);
  const [page, setPage] = useState(1);
  const [prevKey, setPrevKey] = useState(resetKey);
  if (prevKey !== resetKey) {
    setPrevKey(resetKey);
    setPage(1);
  }
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, totalPages);
  return {
    pageSize,
    setPageSize: (n: number) => {
      setPageSize(n);
      setPage(1);
    },
    page: current,
    setPage,
    totalPages,
    pageItems: items.slice((current - 1) * pageSize, current * pageSize),
    from: items.length ? (current - 1) * pageSize + 1 : 0,
    to: Math.min(current * pageSize, items.length),
  };
}

const Pagination = ({ p, total, unit }: { p: ReturnType<typeof useTablePaging>; total: number; unit: string }) =>
  total === 0 ? null : (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-5">
      <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400 tabular-nums">
        Hiển thị <span className="font-semibold text-zinc-900 dark:text-white">{p.from}–{p.to}</span> trong{" "}
        <span className="font-semibold text-zinc-900 dark:text-white">{total}</span> {unit}
      </p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => p.setPage(p.page - 1)}
          disabled={p.page === 1}
          aria-label="Trang trước"
          className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        {Array.from({ length: p.totalPages }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            onClick={() => p.setPage(n)}
            className={cn(
              "w-9 h-9 rounded-full text-[13px] font-semibold tabular-nums transition-colors cursor-pointer",
              n === p.page
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800",
            )}
          >
            {n}
          </button>
        ))}
        <button
          onClick={() => p.setPage(p.page + 1)}
          disabled={p.page === p.totalPages}
          aria-label="Trang sau"
          className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

const EmptyState = ({ title, desc, action }: { title: string; desc: string; action?: ReactNode }) => (
  <div className="py-16 text-center">
    <span className="mx-auto w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400">
      <Inbox className="w-6 h-6" />
    </span>
    <p className="mt-3 text-[14.5px] font-bold text-zinc-900 dark:text-white">{title}</p>
    <p className="mt-1 text-[12.5px] text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">{desc}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

const Toolbar = ({ children }: { children: ReactNode }) => <div className="grid sm:grid-cols-3 gap-3 mb-4">{children}</div>;

const SearchBox = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <label className="flex items-center gap-2 h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white">
    <Search className="w-4 h-4 text-zinc-400 shrink-0" />
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Tìm theo tên tin hoặc mã đơn"
      className="flex-1 min-w-0 bg-transparent text-[13px] outline-none placeholder:text-zinc-400"
    />
  </label>
);

// ─── Bảng đơn cọc (tab Đặt cọc / Hoàn tiền) ─────────────────────────────────
type Pending = { kind: "move-in" | "refund" | "ack" | "withdraw" | "handover"; d: RentalDeposit } | null;

const CONFIRM: Record<NonNullable<Pending>["kind"], { title: string; desc: string; label: string; danger?: boolean }> = {
  "move-in": { title: "Xác nhận đã nhận phòng?", desc: "Tiền cọc được giải ngân cho chủ trọ ngay và không thể yêu cầu hoàn nữa.", label: "Đã nhận phòng" },
  refund: {
    title: "Yêu cầu hoàn cọc?",
    desc: "Bạn được hoàn 70% tiền cọc về Tài khoản nhận tiền (khai ở trang Tài khoản). Admin chuyển khoản rồi cập nhật chứng từ.",
    label: "Gửi yêu cầu hoàn",
    danger: true,
  },
  ack: {
    title: "Xác nhận đơn đặt cọc?",
    desc: "Admin đã nhận đủ tiền cọc của người thuê. Xác nhận để giữ phòng cho họ — đơn chuyển sang Chờ giải ngân, rút được tiền khi người thuê nhận phòng hoặc sau 3 ngày.",
    label: "Xác nhận đơn",
  },
  withdraw: { title: "Rút tiền cọc về tài khoản?", desc: "Admin sẽ chuyển khoản về Tài khoản nhận tiền của bạn.", label: "Tạo lệnh rút" },
  handover: {
    title: "Xác nhận đã nhận tiền cọc?",
    desc: "Bạn đã kiểm tra tiền cọc của người thuê đã về tài khoản. Chủ trọ sẽ thấy đơn ở trạng thái Chờ giải ngân; rút được tiền khi người thuê nhận phòng hoặc sau 3 ngày.",
    label: "Xác nhận đã nhận tiền",
  },
};

/** Mốc của đơn khi mở rộng */
const HOLD_MS = 10 * 60_000;

const Milestones = ({ d, role }: { d: RentalDeposit; role: Role }) => {
  type Step = { label: string; at: string | null; note?: string; failed?: boolean };
  const steps: Step[] = [{ label: "Đặt cọc — giữ chỗ, tạo link thanh toán", at: d.createdAt }];
  // BE chỉ trả expiresAt khi đơn còn PENDING_PAYMENT → đơn đã hết hạn thì tính = lúc tạo + 10 phút
  const holdEnd = d.expiresAt ?? new Date(Date.parse(d.createdAt) + HOLD_MS).toISOString();

  if (d.status === "PENDING_PAYMENT") {
    steps.push({ label: "Thanh toán qua payOS", at: null, note: remaining(holdEnd) ? `Còn ${remaining(holdEnd)} để thanh toán` : "Đang hết hạn…" });
  } else if (d.status === "EXPIRED") {
    steps.push({ label: "Hết hạn giữ chỗ — không thanh toán trong 10 phút", at: holdEnd, failed: true });
  } else if (d.status === "CANCELLED") {
    steps.push({ label: "Không tạo được link thanh toán — hệ thống đã nhả chỗ", at: null, note: "Bạn có thể đặt cọc lại", failed: true });
  } else {
    steps.push({ label: role === "tenant" ? "Thanh toán thành công qua payOS" : "Người thuê thanh toán qua payOS", at: d.paidAt });
    if (d.status === "REFUND_REQUESTED" || d.status === "REFUNDED") {
      steps.push({ label: "Gửi yêu cầu hoàn 70%", at: null, note: "Đã gửi, chờ admin xác nhận" });
      steps.push({ label: "Hoàn thành công", at: d.refundedAt, note: "Admin chuyển khoản về tài khoản ngân hàng của bạn" });
    } else if (role === "tenant") {
      steps.push({
        label: "Nhận phòng",
        at: d.releasedAt,
        note: d.releasedAt
          ? undefined
          : remaining(d.autoReleaseAt)
            ? `Bấm “Đã nhận phòng” khi vào ở — hoặc tự xác nhận sau ${remaining(d.autoReleaseAt)}`
            : undefined,
      });
    } else {
      steps.push({ label: "Admin xác nhận đã nhận tiền, báo chủ trọ", at: d.adminConfirmedAt });
      steps.push({
        label: "Giải ngân cho chủ trọ",
        at: d.releasedAt,
        note: d.releasedAt
          ? d.releaseTrigger === "AUTO" ? "Tự động sau 3 ngày" : "Người thuê xác nhận nhận phòng"
          : remaining(d.autoReleaseAt) ? `Tự giải ngân sau ${remaining(d.autoReleaseAt)}` : undefined,
      });
      if (d.withdrawnAt || d.status === "WITHDRAWN") steps.push({ label: "Chủ trọ đã nhận tiền", at: d.withdrawnAt });
    }
  }
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => (
        <li key={i} className="flex items-start gap-2.5">
          {s.failed ? (
            <XCircle className="w-4 h-4 mt-0.5 text-rose-500 shrink-0" />
          ) : s.at ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-500 shrink-0" />
          ) : (
            <Circle className="w-4 h-4 mt-0.5 text-zinc-300 dark:text-zinc-600 shrink-0" />
          )}
          <div className="min-w-0">
            <p className={cn("text-[13px] font-semibold", s.failed ? "text-rose-600 dark:text-rose-400" : s.at ? "text-zinc-900 dark:text-white" : "text-zinc-400")}>{s.label}</p>
            <p className="text-[11.5px] text-zinc-400">{s.at ? dt(s.at) : s.note ?? "Chưa diễn ra"}</p>
          </div>
        </li>
      ))}
    </ol>
  );
};

/** Nhắc người thuê khai Tài khoản nhận tiền: admin chuyển tiền hoàn về tài khoản này */
const BankReminder = ({ compact = false }: { compact?: boolean }) => {
  const bank = useBankAccount();
  if (!bank.isSuccess || bank.data) return null;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 px-3.5 py-2.5 text-[12.5px] text-amber-800 dark:text-amber-300",
        !compact && "mb-4",
      )}
    >
      <span>
        Bạn chưa khai <b>Tài khoản nhận tiền</b>. Nếu yêu cầu hoàn cọc, admin cần tài khoản này để chuyển khoản trả bạn.
      </span>
      <Link href="/account" className="font-bold underline underline-offset-2 text-amber-900 dark:text-amber-200">
        Khai ngay
      </Link>
    </div>
  );
};

/**
 * mode: deposit (đơn cọc) · refund (đơn đang/đã hoàn) · all (mọi trạng thái — trang admin).
 * role admin: dữ liệu GET /admin/deposits, nút "Xác nhận đã nhận tiền" (HAND_OVER).
 */
export const DepositTable = ({ mode, role }: { mode: "deposit" | "refund" | "all"; role: Role }) => {
  const mine = useMyDeposits(role !== "admin");
  const adminAll = useAdminDeposits(role === "admin");
  const q = role === "admin" ? adminAll : mine;
  const withdrawals = useMyWithdrawals(role === "landlord");
  const handOver = useHandOverDeposit();
  const moveIn = useConfirmMoveIn();
  const refund = useRequestRefund();
  const ack = useAcknowledgeDeposit();
  const withdraw = useCreateWithdrawal();

  const tabStatuses = (
    mode === "deposit" ? DEPOSIT_TAB_STATUSES : mode === "refund" ? REFUND_TAB_STATUSES : ALL_STATUSES
  ).filter(
    (s) => !(role === "tenant" && s === "WITHDRAWN"),
  );
  const base = useMemo(() => (q.data ?? []).filter((d) => tabStatuses.includes(d.status)), [q.data, tabStatuses]);
  const [status, setStatus] = useState<"all" | DepositStatus>("all");
  const [kw, setKw] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);

  const list = useMemo(() => {
    const k = kw.trim().toLowerCase();
    return base.filter(
      (d) => (status === "all" || viewStatus(d.status, role) === status) && (!k || d.listingTitle.toLowerCase().includes(k) || shortId(d.id).toLowerCase().includes(k)),
    );
  }, [base, status, kw, role]);
  const p = useTablePaging(list, `${status}|${kw}`);

  const withdrawnIds = new Set((withdrawals.data ?? []).filter((w) => w.status !== "FAILED").map((w) => w.depositId));
  const gridCols = role === "landlord" ? "md:grid-cols-[96px_1fr_120px_100px_140px_170px_44px]" : "md:grid-cols-[100px_1fr_130px_120px_150px_44px]";
  const withdrawalByDeposit = new Map((withdrawals.data ?? []).filter((w) => w.status !== "FAILED").map((w) => [w.depositId, w]));

  const bank = useBankAccount(role === "landlord");
  const warnNoBank = () =>
    toast.warning("Chưa khai tài khoản nhận tiền", {
      description: "Khai tài khoản ngân hàng để admin chuyển tiền cọc về cho bạn, rồi bấm Yêu cầu rút tiền lại.",
      action: {
        label: "Khai ngay",
        onClick: () => {
          const el = document.getElementById("bank-account");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
          else window.location.assign("/landlord/deposits#bank-account");
        },
      },
    });
  /** Bấm Yêu cầu rút tiền: chưa khai tài khoản ngân hàng thì chỉ báo toast, không mở hộp xác nhận */
  const requestWithdraw = (d: RentalDeposit) => {
    if (bank.isSuccess && !bank.data) return warnNoBank();
    setPending({ kind: "withdraw", d });
  };

  const run = async () => {
    if (!pending) return;
    const { kind, d } = pending;
    try {
      if (kind === "move-in") await moveIn.mutateAsync(d.id);
      if (kind === "refund") await refund.mutateAsync(d.id);
      if (kind === "ack") await ack.mutateAsync(d.id);
      if (kind === "withdraw") await withdraw.mutateAsync(d.id);
      if (kind === "handover") await handOver.mutateAsync(d.id);
      toast.success(CONFIRM[kind].label, { description: d.listingTitle });
    } catch (err) {
      if (err instanceof ApiError && err.code === "PAYMENT_BANK_ACCOUNT_MISSING") {
        setPending(null);
        warnNoBank();
        return;
      }
      toastError(err, "Không thực hiện được");
      throw err;
    }
  };

  const amountOf = (d: RentalDeposit) => (mode === "refund" ? Math.round(d.amountVnd * 0.7) : d.amountVnd);

  return (
    <div>
      {mode === "refund" && role === "tenant" && <BankReminder />}

      <Toolbar>
        <SearchBox value={kw} onChange={setKw} />
        <CustomSelect
          value={status}
          onChange={(v) => setStatus(v as "all" | DepositStatus)}
          options={[
            { value: "all", label: "Tất cả trạng thái" },
            ...tabStatuses.map((s) => ({ value: s, label: labelOf(s, role) })),
          ]}
        />
        <CustomSelect options={PAGE_SIZE_OPTIONS} value={String(p.pageSize)} onChange={(v) => p.setPageSize(Number(v))} />
      </Toolbar>

      <div className={cn("hidden md:grid gap-4 px-1 pb-3 text-[12px] font-medium text-zinc-400 border-b border-zinc-100 dark:border-zinc-800", gridCols)}>
        <span>Mã đơn</span>
        <span>Bất động sản</span>
        <span className="text-right">{mode === "refund" ? "Số tiền hoàn" : "Tiền cọc"}</span>
        <span>Ngày tạo</span>
        <span>Trạng thái</span>
        {role === "landlord" && <span>Thao tác</span>}
        <span />
      </div>

      {q.isLoading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-[13px] text-zinc-400">
          <Loader2 className="w-4 h-4 animate-spin" /> Đang tải…
        </div>
      ) : list.length === 0 ? (
        base.length === 0 ? (
          mode === "all" ? (
            <EmptyState title="Chưa có đơn đặt cọc nào" desc="Đơn xuất hiện ngay khi người thuê bấm đặt cọc giữ chỗ." />
          ) : mode === "deposit" ? (
            <EmptyState
              title="Chưa có đơn đặt cọc"
              desc="Bấm “Đặt cọc giữ chỗ” ở trang chi tiết một tin cho thuê để giữ chỗ 10 phút và thanh toán qua payOS."
              action={
                <Link href="/properties?type=rent" className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[12.5px] font-semibold no-underline">
                  Tìm phòng cho thuê <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              }
            />
          ) : (
            <EmptyState title="Chưa có yêu cầu hoàn tiền" desc="Trong 48 giờ sau khi thanh toán, bạn có thể bấm “Yêu cầu hoàn 70%” ở đơn bên tab Đặt cọc. Đơn đã gửi yêu cầu sẽ hiện ở đây." />
          )
        ) : (
          <EmptyState title="Không có đơn nào khớp bộ lọc" desc="Thử đổi trạng thái hoặc từ khóa tìm kiếm." />
        )
      ) : (
        <ul>
          {p.pageItems.map((d) => {
            const open = expanded === d.id;
            const acts = d.allowedActions;
            const canWithdraw = role === "landlord" && (d.status === "RELEASED" || d.status === "REFUNDED") && !withdrawnIds.has(d.id);
            return (
              <li key={d.id} className="border-b border-zinc-100 dark:border-zinc-800">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setExpanded(open ? null : d.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setExpanded(open ? null : d.id);
                    }
                  }}
                  className={cn("w-full grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-1 py-3.5 text-left cursor-pointer group", gridCols)}
                >
                  <span className="text-[12.5px] font-mono font-semibold text-zinc-500">#{shortId(d.id)}</span>
                  <span className="col-span-2 md:col-span-1 min-w-0 order-last md:order-0">
                    <span className="block text-[13px] font-semibold text-zinc-900 dark:text-white truncate">{d.listingTitle}</span>
                    {d.status === "PENDING_PAYMENT" && remaining(d.expiresAt) && (
                      <span className="flex items-center gap-1 text-[11.5px] text-amber-600 dark:text-amber-400">
                        <Clock className="w-3 h-3" /> Còn {remaining(d.expiresAt)} để thanh toán
                      </span>
                    )}
                    {role === "tenant" && acts.includes("REQUEST_REFUND") && remaining(d.refundDeadlineAt) && (
                      <span className="flex items-center gap-1 text-[11.5px] text-zinc-500 dark:text-zinc-400">
                        <Undo2 className="w-3 h-3" /> Có thể yêu cầu hoàn 70% · còn {remaining(d.refundDeadlineAt)}
                      </span>
                    )}
                  </span>
                  <span className="hidden md:block text-right text-[13.5px] font-bold tabular-nums text-zinc-900 dark:text-white">{vnd(amountOf(d))}</span>
                  <span className="hidden md:block text-[12.5px] text-zinc-500 tabular-nums">{dt(d.createdAt).split(" ").pop()}</span>
                  <span className="hidden md:block">
                    <StatusPill status={d.status} role={role} d={d} />
                  </span>
                  {role === "landlord" && (
                    <span className="col-span-2 md:col-span-1 order-last md:order-0">
                      <WithdrawCell d={d} withdrawal={withdrawalByDeposit.get(d.id)} onWithdraw={() => requestWithdraw(d)} />
                    </span>
                  )}
                  <span className="flex items-center gap-2 justify-end">
                    <span className="md:hidden">
                      <StatusPill status={d.status} role={role} d={d} />
                    </span>
                    <span
                      className={cn(
                        "w-8 h-8 rounded-full border flex items-center justify-center transition-all",
                        open
                          ? "bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-900 rotate-90"
                          : "border-zinc-200 dark:border-zinc-700 text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-white",
                      )}
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </span>
                </div>

                {open && (
                  <div className="pb-5 pt-1 animate-in fade-in-0 slide-in-from-top-1 duration-200">
                    <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 grid md:grid-cols-[1fr_260px] gap-5">
                      <Milestones d={d} role={role} />
                      <div className="space-y-3">
                        <div className="rounded-xl bg-white dark:bg-zinc-900 p-3.5">
                          <p className="text-[11.5px] text-zinc-400">Tiền cọc</p>
                          <p className="text-[20px] font-black tabular-nums text-zinc-900 dark:text-white">{vnd(d.amountVnd)}</p>
                          {mode === "refund" && <p className="text-[12px] text-zinc-500">Hoàn 70%: {vnd(amountOf(d))}</p>}
                          {role !== "tenant" && (
                            <p className="mt-1.5 text-[11.5px] text-zinc-400">
                              Người thuê #{shortId(d.tenantId)}
                              {role === "admin" && <> · Chủ trọ #{shortId(d.ownerId)}</>}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          {d.checkoutUrl && (
                            <a href={d.checkoutUrl} onClick={() => rememberCheckout(d.id)} target="_blank" rel="noreferrer" className="h-9 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[12.5px] font-semibold flex items-center justify-center gap-1.5 no-underline">
                              <CreditCard className="w-3.5 h-3.5" /> Thanh toán tiếp
                            </a>
                          )}
                          {acts.includes("CONFIRM_MOVE_IN") && (
                            <ActionBtn primary onClick={() => setPending({ kind: "move-in", d })}>Đã nhận phòng</ActionBtn>
                          )}
                          {acts.includes("REQUEST_REFUND") && (
                            <ActionBtn danger onClick={() => setPending({ kind: "refund", d })}>
                              Yêu cầu hoàn 70%{remaining(d.refundDeadlineAt) ? ` · còn ${remaining(d.refundDeadlineAt)}` : ""}
                            </ActionBtn>
                          )}
                          {acts.includes("HAND_OVER") && <ActionBtn primary onClick={() => setPending({ kind: "handover", d })}>Xác nhận đã nhận tiền</ActionBtn>}
                          {canWithdraw && (
                            <ActionBtn primary onClick={() => requestWithdraw(d)}>
                              <Banknote className="w-3.5 h-3.5" /> Rút tiền
                            </ActionBtn>
                          )}
                          <Link href={`/properties/${d.listingId}`} className="h-9 rounded-lg bg-zinc-200/70 dark:bg-zinc-700 text-[12.5px] font-semibold text-zinc-900 dark:text-white flex items-center justify-center gap-1.5 no-underline hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-zinc-900 transition-colors">
                            Xem tin đăng <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Pagination p={p} total={list.length} unit="đơn" />

      {pending && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setPending(null)}
          title={CONFIRM[pending.kind].title}
          description={
            <>
              <span className="font-semibold text-zinc-800 dark:text-zinc-100">{pending.d.listingTitle}</span> ·{" "}
              {vnd(pending.kind === "refund" ? Math.round(pending.d.amountVnd * 0.7) : pending.d.amountVnd)}
              <br />
              {CONFIRM[pending.kind].desc}
              {pending.kind === "refund" && (
                <div className="mt-3">
                  <BankReminder compact />
                </div>
              )}
            </>
          }
          confirmLabel={CONFIRM[pending.kind].label}
          danger={CONFIRM[pending.kind].danger}
          onConfirm={run}
        />
      )}
    </div>
  );
};

const ActionBtn = ({ children, onClick, primary, danger }: { children: ReactNode; onClick: () => void; primary?: boolean; danger?: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "h-9 rounded-lg text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
      primary && "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900",
      danger && "border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300",
    )}
  >
    {children}
  </button>
);

// ─── Bảng lịch sử giao dịch ─────────────────────────────────────────────────
/** Ghép giao dịch với tên tin đăng (từ đơn cọc của mình) + nhãn theo vai trò */
export const useTxRows = (role: "tenant" | "landlord") => {
  const q = useMyTransactions();
  const deposits = useMyDeposits();
  const rows = useMemo(() => {
    const titles = new Map((deposits.data ?? []).map((d) => [d.id, d.listingTitle]));
    return (q.data ?? []).flatMap((t) => {
      const view = TX_VIEW[role][t.type];
      return view ? [{ ...t, view, title: t.depositId ? titles.get(t.depositId) : undefined }] : [];
    });
  }, [q.data, deposits.data, role]);
  return { q, rows };
};

const TxAmount = ({ sign, amount }: { sign: 1 | -1 | 0; amount: number }) => (
  <span
    className={cn(
      "text-right text-[13.5px] font-bold tabular-nums",
      sign > 0 ? "text-emerald-600 dark:text-emerald-400" : sign < 0 ? "text-zinc-900 dark:text-white" : "text-zinc-400",
    )}
  >
    {sign > 0 ? "+" : sign < 0 ? "−" : ""}
    {vnd(amount)}
  </span>
);

export const TransactionTable = ({ role }: { role: "tenant" | "landlord" }) => {
  const { q, rows: base } = useTxRows(role);
  const [type, setType] = useState<"all" | WalletTxType>("all");
  const [kw, setKw] = useState("");
  const list = useMemo(() => {
    const k = kw.trim().toLowerCase();
    return base.filter(
      (t) =>
        (type === "all" || t.type === type) &&
        (!k || t.title?.toLowerCase().includes(k) || (t.depositId && shortId(t.depositId).toLowerCase().includes(k))),
    );
  }, [base, type, kw]);
  const p = useTablePaging(list, `${type}|${kw}`);
  const types = Object.keys(TX_VIEW[role]) as WalletTxType[];

  return (
    <div>
      <Toolbar>
        <SearchBox value={kw} onChange={setKw} />
        <CustomSelect
          value={type}
          onChange={(v) => setType(v as "all" | WalletTxType)}
          options={[
            { value: "all", label: "Tất cả loại" },
            ...types.map((t) => ({ value: t, label: TX_VIEW[role][t]!.label })),
          ]}
        />
        <CustomSelect options={PAGE_SIZE_OPTIONS} value={String(p.pageSize)} onChange={(v) => p.setPageSize(Number(v))} />
      </Toolbar>


      {q.isLoading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-[13px] text-zinc-400">
          <Loader2 className="w-4 h-4 animate-spin" /> Đang tải…
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          title={base.length === 0 ? "Chưa có giao dịch" : "Không có giao dịch nào khớp bộ lọc"}
          desc={
            base.length === 0
              ? role === "tenant"
                ? "Giao dịch xuất hiện khi bạn thanh toán tiền cọc hoặc nhận tiền hoàn."
                : "Giao dịch xuất hiện khi người thuê đặt cọc tin của bạn hoặc khi bạn nhận tiền cọc."
              : "Thử đổi loại giao dịch hoặc từ khóa."
          }
        />
      ) : (
        <ul>
          {p.pageItems.map((t) => (
            <li key={t.id} className="flex items-start justify-between gap-4 px-1 py-3.5 border-b border-zinc-100 dark:border-zinc-800">
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-zinc-900 dark:text-white">{t.view.label}</p>
                {t.title && <p className="truncate text-[12.5px] font-medium text-zinc-600 dark:text-zinc-300">{t.title}</p>}
                <p className="mt-0.5 text-[12px] text-zinc-500 dark:text-zinc-400">{t.view.desc}</p>
                <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] text-zinc-400">
                  {t.depositId && (
                    <span>
                      Mã đơn <span className="font-mono font-semibold text-zinc-500">#{shortId(t.depositId)}</span>
                    </span>
                  )}
                  <span>
                    Thời gian <span className="tabular-nums text-zinc-500">{dt(t.createdAt)}</span>
                  </span>
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[11px] text-zinc-400">Số tiền</p>
                <TxAmount sign={t.view.sign} amount={t.amountVnd} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pagination p={p} total={list.length} unit="giao dịch" />
    </div>
  );
};
