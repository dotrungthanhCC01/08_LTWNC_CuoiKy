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
  RotateCcw,
  FileText,
  LogOut,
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
  hasDepositPageAction,
  type DepositStatus,
  type RentalDeposit,
} from "@/features/rental/api/rental.api";
import {
  useConfirmWithdrawalReceived,
  useConfirmRefundReceived,
  useMyRefunds,
  type RefundRequest,
  useCreateWithdrawal,
  useMyTransactions,
  useMyWithdrawals,
  useAdminWithdrawals,
  useAdminRefunds,
  type WalletTxType,
  type Withdrawal,
} from "@/features/payments/api/payments.api";
import { ReceiptViewer } from "@/features/payments/components/ReceiptViewer";
import { MONEY_CLS, TX_VIEW, dt, ownerShareAfterRefund, refundShare, shortId, vnd, type Tone } from "@/features/rental/lib/labels";
import { StatusPill as TonePill } from "@/features/rental/components/RentalUi";
import { ConfirmDialog } from "@/features/rental/components/RentalUi";
import { cn } from "@/lib/utils";
import { rememberCheckout } from "@/features/deposits/lib/pendingCheckout";
import { useBankAccount } from "@/features/user/api/bank-account.api";
import { EditBankAccountDialog } from "@/features/user/components/EditBankAccountDialog";
import { useAuth } from "@/features/auth/context/AuthContext";
import { RESTRICTED_HINT, useLandlordRestricted } from "@/features/maintenance/components/MaintenanceRestrictionBanner";
import { useTablePaging } from "@/hooks/useTablePaging";

// ─── Trạng thái đơn (đúng 8 trạng thái API rental) ───────────────────────────
const STATUS: Record<DepositStatus, { label: string; tone: Tone }> = {
  PENDING_PAYMENT: { label: "Đang giữ chỗ", tone: "warning" },
  PAID: { label: "Đã thanh toán", tone: "info" },
  RELEASED: { label: "Đã giải ngân", tone: "success" },
  WITHDRAWN: { label: "Chủ trọ đã nhận tiền", tone: "success" },
  REFUND_REQUESTED: { label: "Chờ xác nhận hoàn", tone: "warning" },
  REFUNDED: { label: "Hoàn thành công", tone: "success" },
  EXPIRED: { label: "Hết hạn giữ chỗ", tone: "neutral" },
  // BE không có thao tác "hủy" cho người dùng: CANCELLED chỉ do hệ thống đặt khi không tạo được link payOS
  CANCELLED: { label: "Lỗi tạo thanh toán", tone: "neutral" },
};

// CANCELLED (không tạo được link thanh toán) không hiện: người thuê đã thấy báo lỗi ngay lúc đặt, không có việc gì để xử lý
const DEPOSIT_TAB_STATUSES: DepositStatus[] = ["PENDING_PAYMENT", "PAID", "RELEASED", "WITHDRAWN", "EXPIRED"];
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
];

export const PAGE_SIZE_OPTIONS = [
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
const LANDLORD_LABEL: Partial<Record<DepositStatus, string>> = {
  RELEASED: "Đã giải ngân · rút được",
  WITHDRAWN: "Đã nhận tiền",
  REFUND_REQUESTED: "Khách yêu cầu hoàn 70%",
  REFUNDED: "Đã hoàn khách · rút 30%",
};
/** Màu riêng của chủ trọ: đơn đã hoàn còn 30% chờ rút → vàng để nổi bật */
/** Màu riêng của chủ trọ: việc cần chủ trọ làm (rút tiền) → vàng */
const LANDLORD_TONE: Partial<Record<DepositStatus, Tone>> = { RELEASED: "warning", REFUNDED: "warning" };
/** Admin: đơn đã hoàn 70% cho người thuê, còn 30% chủ trọ rút */
const ADMIN_LABEL: Partial<Record<DepositStatus, string>> = { REFUNDED: "Đã hoàn 70% khách" };
const labelOf = (s: DepositStatus, role: Role, d?: RentalDeposit) =>
  (s === "PAID" && d && paidLabel(d, role)) ||
  (role === "admin" && ADMIN_LABEL[s]) ||
  (role === "tenant" && TENANT_LABEL[s]) ||
  (role === "landlord" && LANDLORD_LABEL[s]) ||
  STATUS[s].label;

type PillOverride = { label: string; tone: "rose" | "amber" | "emerald" };
type TableRow = { d: RentalDeposit; part?: "tenant" | "owner"; key: string };

/**
 * Toàn bộ nhãn trạng thái một bảng có thể hiện (đúng chữ trên cột Trạng thái), theo vai trò và các trạng thái của tab.
 * Gồm nhãn gốc của đơn + nhãn riêng (bị từ chối, phần 70%/30% của admin, tiến độ rút 30% của chủ trọ).
 */
const possibleLabels = (role: Role, statuses: DepositStatus[]) => {
  const has = (s: DepositStatus) => statuses.includes(s);
  const out: string[] = [];
  for (const s of statuses) {
    if (role === "admin" && (s === "REFUND_REQUESTED" || s === "REFUNDED")) continue; // admin: tách 2 phần bên dưới
    if (s === "PAID" && role === "admin") out.push("Chờ xác nhận tiền", "Chờ giải ngân");
    else out.push(labelOf(viewStatus(s, role), role));
  }
  if (role === "tenant") {
    if (has("PAID")) out.push("Bị từ chối hoàn");
  }
  if (role === "landlord") {
    if (has("RELEASED") || has("REFUNDED")) out.push("Lệnh rút bị từ chối");
    if (has("REFUNDED")) out.push("Chờ admin chuyển 30%", "Admin đã chuyển 30%", "Đã nhận 30%");
  }
  if (role === "admin") {
    // Thay nhãn gốc của RELEASED/WITHDRAWN bằng tiến độ rút tiền (giống cột Trạng thái)
    const drop = new Set([labelOf("RELEASED", role), labelOf("WITHDRAWN", role)]);
    const kept = out.filter((l) => !drop.has(l));
    out.length = 0;
    out.push(...kept);
    if (has("RELEASED") || has("WITHDRAWN"))
      out.push("Chờ chủ trọ rút tiền", "Chờ chuyển tiền chủ trọ", "Chờ chủ trọ xác nhận", "Chủ trọ đã nhận tiền", "Lệnh rút bị từ chối");
    if (has("REFUND_REQUESTED") || has("REFUNDED"))
      out.push("Chờ hoàn 70% người thuê", "Chờ người thuê xác nhận", "Chờ chủ trọ rút 30%", "Chờ chuyển 30% chủ trọ", "Hoàn tất hoàn cọc");
  }
  return [...new Set(out)];
};

/**
 * Admin, mỗi đơn một dòng: nhãn = bước đang chờ của cả đơn (việc của admin trước, rồi tới người nhận xác nhận).
 * Đơn hoàn: hoàn 70% cho người thuê + chuyển 30% cho chủ trọ. Đơn thường: rút tiền cọc của chủ trọ.
 */
const adminPayoutPill = (d: RentalDeposit, r?: RefundRequest, w?: Withdrawal, failedW?: Withdrawal): PillOverride | undefined => {
  if (d.status === "REFUND_REQUESTED") {
    return { label: "Chờ hoàn 70% người thuê", tone: "amber" };
  }
  if (d.status === "REFUNDED") {
    if (w?.status === "PENDING") return { label: "Chờ chuyển 30% chủ trọ", tone: "amber" };
    if (!w && failedW) return { label: "Lệnh rút bị từ chối", tone: "rose" };
    if (r && !r.tenantConfirmedAt) return { label: "Chờ người thuê xác nhận", tone: "amber" };
    if (!w) return { label: "Chờ chủ trọ rút 30%", tone: "amber" };
    if (!w.ownerConfirmedAt) return { label: "Chờ chủ trọ xác nhận", tone: "amber" };
    return { label: "Hoàn tất hoàn cọc", tone: "emerald" };
  }
  if (d.status === "RELEASED" || d.status === "WITHDRAWN") {
    if (w?.status === "PENDING") return { label: "Chờ chuyển tiền chủ trọ", tone: "amber" };
    if (!w && failedW && d.status === "RELEASED") return { label: "Lệnh rút bị từ chối", tone: "rose" };
    if (!w && d.status === "RELEASED") return { label: "Chờ chủ trọ rút tiền", tone: "amber" };
    if (w && !w.ownerConfirmedAt) return { label: "Chờ chủ trọ xác nhận", tone: "amber" };
    return { label: "Chủ trọ đã nhận tiền", tone: "emerald" };
  }
  return undefined;
};
const OVERRIDE_TONE: Record<PillOverride["tone"], Tone> = { rose: "danger", amber: "warning", emerald: "success" };

/** Nhãn trạng thái đơn — cùng kiểu StatusPill dùng chung (labels TONE_CLS) ở mọi trang */
const StatusPill = ({ status: raw, role, d, override }: { status: DepositStatus; role: Role; d?: RentalDeposit; override?: PillOverride }) => {
  if (override) return <TonePill label={override.label} tone={OVERRIDE_TONE[override.tone]} />;
  const status = viewStatus(raw, role);
  const tone = (role === "landlord" && LANDLORD_TONE[status]) || STATUS[status].tone;
  return <TonePill label={labelOf(status, role, d)} tone={tone} />;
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
  failed,
  onWithdraw,
}: {
  d: RentalDeposit;
  withdrawal?: Withdrawal;
  /** Lệnh rút gần nhất bị admin từ chối (khi chưa có lệnh mới) */
  failed?: Withdrawal;
  onWithdraw: () => void;
}) => {
  if (withdrawal) return <WithdrawalStatusCell w={withdrawal} title={d.listingTitle} />;
  if ((d.status === "RELEASED" || d.status === "REFUNDED") && failed)
    return (
      <span onClick={(e) => e.stopPropagation()} className="inline-flex flex-col items-start gap-1">
        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-rose-600 dark:text-rose-400">
          <XCircle className="h-3.5 w-3.5" /> Admin từ chối lệnh rút
        </span>
        {failed.reason && <span className="max-w-[190px] text-[11.5px] leading-snug text-zinc-500">Lý do: {failed.reason}</span>}
        <button
          type="button"
          onClick={onWithdraw}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-[12px] font-semibold text-white hover:bg-emerald-700 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Tạo lệnh rút lại
        </button>
      </span>
    );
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
        <Banknote className="h-3.5 w-3.5" /> {d.status === "REFUNDED" ? `Rút 30% · ${vnd(ownerShareAfterRefund(d.amountVnd))}` : "Yêu cầu rút tiền"}
      </button>
    );
  if (d.status === "PAID") return <LockedWithdrawButton d={d} />;
  return <span className="text-[12px] text-zinc-300 dark:text-zinc-600">—</span>;
};

/**
 * Nút "Yêu cầu rút tiền" khi chưa đủ điều kiện: hiện sẵn nhưng mờ, không bấm được, kèm đồng hồ đếm ngược
 * tới lúc tự giải ngân (sớm hơn nếu người thuê bấm "Đã nhận phòng" — bấm Làm mới là nút sáng lên).
 */
const LockedWithdrawButton = ({ d, label = "Yêu cầu rút tiền", block }: { d: RentalDeposit; label?: string; block?: boolean }) => {
  const now = useNow(); // tự chạy mỗi giây, không bắt cả bảng vẽ lại
  const left = d.autoReleaseAt ? Date.parse(d.autoReleaseAt) - now : 0;
  return (
    <span
      onClick={(e) => e.stopPropagation()}
      title="Rút được khi người thuê bấm Đã nhận phòng hoặc khi hết thời gian đếm ngược"
      className={cn("inline-flex flex-col gap-1", block ? "items-stretch" : "items-start")}
    >
      <button
        type="button"
        disabled
        aria-disabled
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 font-semibold text-white opacity-35 cursor-not-allowed",
          block ? "h-9 text-[12.5px]" : "h-8 text-[12px]",
        )}
      >
        <Banknote className="h-3.5 w-3.5" /> {label}
      </button>
      <span className={cn("inline-flex items-center gap-1 text-[11px] text-zinc-400", block && "justify-center")}>
        <Clock className="h-3 w-3" />
        {left > 0 ? (
          <>
            Mở sau <span className="font-mono font-semibold tabular-nums">{countdown(left)}</span>
          </>
        ) : (
          "Đang tự giải ngân · bấm Làm mới"
        )}
      </span>
    </span>
  );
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

/**
 * Ô "Tiền hoàn về" của người thuê: chờ admin chuyển / bị từ chối (kèm lý do) / admin đã chuyển → xem bill,
 * bấm "Đã nhận được tiền" / đã nhận.
 */
const RefundStatusCell = ({
  r,
  title,
  canRetry,
  noBank,
  onRetry,
}: {
  r: RefundRequest;
  title: string;
  /** Bị từ chối nhưng còn trong hạn 48 giờ → được gửi lại yêu cầu hoàn */
  canRetry?: boolean;
  noBank?: boolean;
  onRetry?: () => void;
}) => {
  const [open, setOpen] = useState(false);
  const confirm = useConfirmRefundReceived();
  const done = async () => {
    try {
      await confirm.mutateAsync(r.id);
      toast.success("Đã xác nhận nhận tiền hoàn", { description: `${vnd(r.amountVnd)} · ${title}` });
      setOpen(false);
    } catch (err) {
      toastError(err, "Không xác nhận được");
    }
  };
  const viewer = r.receiptUrl && (
    <ReceiptViewer
      url={r.receiptUrl}
      title={`${title} · hoàn ${vnd(r.amountVnd)} · chuyển lúc ${dt(r.processedAt)}`}
      open={open}
      onOpenChange={setOpen}
      footer={
        r.tenantConfirmedAt ? (
          <span className="text-[12.5px] text-muted-foreground">Bạn đã xác nhận nhận tiền lúc {dt(r.tenantConfirmedAt)}</span>
        ) : (
          <>
            <span className="mr-auto text-[12px] text-muted-foreground">Kiểm tra tài khoản ngân hàng đã nhận {vnd(r.amountVnd)}</span>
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

  return (
    <span onClick={(e) => e.stopPropagation()} className="inline-flex flex-col items-start gap-1">
      {r.status === "PENDING_ADMIN" || r.status === "FAILED" ? (
        <span className="text-[12px] font-medium text-zinc-500">Chờ admin chuyển tiền hoàn</span>
      ) : r.status === "REJECTED" ? (
        <>
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-rose-600 dark:text-rose-400">
            <XCircle className="h-3.5 w-3.5" /> Admin từ chối hoàn
          </span>
          {r.reason && <span className="max-w-[190px] text-[11.5px] leading-snug text-zinc-500">Lý do: {r.reason}</span>}
          {canRetry ? (
              <button
                type="button"
                disabled={noBank}
                title={noBank ? "Khai tài khoản nhận tiền trước khi gửi lại" : undefined}
                onClick={onRetry}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-[12px] font-semibold text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-900/60 dark:text-rose-300 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Yêu cầu hoàn lại
              </button>
            ) : (
              <span className="text-[11px] text-zinc-400">Đã hết hạn 48 giờ để gửi lại</span>
            )}
        </>
      ) : r.tenantConfirmedAt ? (
        <>
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" /> Đã nhận tiền hoàn
          </span>
          {r.receiptUrl && (
            <button type="button" onClick={() => setOpen(true)} className="text-[11.5px] text-zinc-500 underline underline-offset-2 hover:text-zinc-900 dark:hover:text-white cursor-pointer">
              Xem bill
            </button>
          )}
        </>
      ) : (
        <button
          type="button"
          onClick={() => (r.receiptUrl ? setOpen(true) : done())}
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
/** Phân trang dùng chung: hook generic ở src/hooks/useTablePaging.ts */

export const Pagination = ({ p, total, unit }: { p: { page: number; setPage: (n: number) => void; totalPages: number; from: number; to: number }; total: number; unit: string }) =>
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

const Toolbar = ({ children }: { children: ReactNode }) => <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">{children}</div>;

type DepositSort = "newest" | "oldest" | "todo" | "amountDesc" | "amountAsc";
const DEPOSIT_SORT_OPTIONS: { value: DepositSort; label: string }[] = [
  { value: "newest", label: "Mới nhất" },
  { value: "oldest", label: "Cũ nhất" },
  { value: "todo", label: "Cần xử lý trước" },
  { value: "amountDesc", label: "Số tiền cao → thấp" },
  { value: "amountAsc", label: "Số tiền thấp → cao" },
];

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

/**
 * Toàn bộ các bước của đơn (kể cả bước chưa tới):
 * xong → tích xanh · đang chờ → đồng hồ vàng · chưa tới → vòng xám · thất bại → dấu X đỏ.
 */
const Milestones = ({
  d,
  role,
  withdrawal,
  failedWithdrawal,
  refund,
  rejectedRefunds = [],
  part,
}: {
  d: RentalDeposit;
  role: Role;
  withdrawal?: Withdrawal;
  failedWithdrawal?: Withdrawal;
  refund?: RefundRequest;
  /** Các lần yêu cầu hoàn trước đó bị admin từ chối (cũ → mới) — giữ lại trong các bước */
  rejectedRefunds?: RefundRequest[];
  /** Admin: một đơn hoàn tách 2 dòng — phần hoàn 70% cho người thuê / phần 30% cho chủ trọ */
  part?: "tenant" | "owner";
}) => {
  type Step = { label: string; at: string | null; note?: string; failed?: boolean };
  const steps: Step[] = [{ label: "Đặt cọc — giữ chỗ, tạo link thanh toán", at: d.createdAt }];
  // BE chỉ trả expiresAt khi đơn còn PENDING_PAYMENT → đơn đã hết hạn thì tính = lúc tạo + 10 phút
  const holdEnd = d.expiresAt ?? new Date(Date.parse(d.createdAt) + HOLD_MS).toISOString();
  const releaseNote = d.releasedAt
    ? d.releaseTrigger === "AUTO" ? "Tự động sau 3 ngày" : "Người thuê xác nhận nhận phòng"
    : remaining(d.autoReleaseAt) ? `Khi người thuê nhận phòng — hoặc tự động sau ${remaining(d.autoReleaseAt)}` : "Khi người thuê nhận phòng hoặc sau 3 ngày";

  /** Bước tạo lệnh rút; từng bị admin từ chối thì chèn: lệnh cũ → bị từ chối (lý do) → tạo lệnh rút lại */
  const pushCreateWithdrawal = (label: string, at: string | null) => {
    if (!failedWithdrawal) {
      steps.push({ label, at });
      return;
    }
    steps.push({ label, at: failedWithdrawal.createdAt });
    steps.push({ label: "Admin từ chối lệnh rút", at: failedWithdrawal.processedAt, note: failedWithdrawal.reason ?? undefined, failed: true });
    steps.push({ label: "Chủ trọ tạo lệnh rút lại", at: withdrawal?.createdAt ?? null, note: "Kiểm tra tài khoản nhận tiền rồi bấm “Tạo lệnh rút lại”" });
  };

  if (d.status === "EXPIRED") {
    steps.push({ label: "Hết hạn giữ chỗ — không thanh toán trong 10 phút", at: holdEnd, failed: true });
  } else if (d.status === "CANCELLED") {
    steps.push({ label: "Không tạo được link thanh toán — hệ thống đã nhả chỗ", at: null, failed: true });
  } else {
    steps.push({
      label: role === "tenant" ? "Thanh toán qua payOS" : "Người thuê thanh toán qua payOS",
      at: d.paidAt,
      note: d.status === "PENDING_PAYMENT" ? (remaining(holdEnd) ? `Còn ${remaining(holdEnd)} để thanh toán` : "Đang hết hạn…") : undefined,
    });
    if (role === "tenant" && refund?.status === "REJECTED") {
      steps.push({ label: "Gửi yêu cầu hoàn 70%", at: refund.createdAt });
      steps.push({
        label: "Admin từ chối hoàn",
        at: refund.processedAt,
        note: refund.reason ?? undefined,
        failed: true,
      });
      if (d.allowedActions.includes("REQUEST_REFUND"))
        steps.push({
          label: "Gửi lại yêu cầu hoàn 70%",
          at: null,
          note: remaining(d.refundDeadlineAt) ? `Còn ${remaining(d.refundDeadlineAt)} để gửi lại` : undefined,
        });
      steps.push({ label: "Nhận phòng", at: d.releasedAt, note: d.releasedAt ? undefined : releaseNote.replace("Khi người thuê nhận phòng", "Bấm “Đã nhận phòng” khi vào ở") });
    } else if (d.status === "REFUND_REQUESTED" || d.status === "REFUNDED") {
      // Lịch sử: những lần yêu cầu hoàn bị từ chối trước lần hiện tại
      for (const r of rejectedRefunds) {
        steps.push({ label: role === "tenant" ? "Gửi yêu cầu hoàn 70%" : "Người thuê yêu cầu hoàn 70%", at: r.createdAt });
        steps.push({ label: "Admin từ chối hoàn", at: r.processedAt, note: r.reason ?? undefined, failed: true });
      }
      const again = rejectedRefunds.length > 0;
      steps.push({
        label: role === "tenant" ? (again ? "Gửi lại yêu cầu hoàn 70%" : "Gửi yêu cầu hoàn 70%") : again ? "Người thuê gửi lại yêu cầu hoàn 70%" : "Người thuê yêu cầu hoàn 70%",
        at: refund?.createdAt ?? d.refundedAt ?? d.paidAt,
      });
      steps.push({ label: `Admin hoàn 70% kèm bill · ${vnd(refundShare(d.amountVnd))}`, at: d.refundedAt ?? (refund?.status === "COMPLETED" ? refund.processedAt : null), note: "Chuyển khoản về tài khoản ngân hàng đã khai báo" });
      // Phần 70% của người thuê: kết thúc khi người thuê xác nhận đã nhận tiền
      if (role === "tenant" || role === "admin" || part === "tenant")
        steps.push({
          label: role === "tenant" ? "Bạn xác nhận đã nhận tiền hoàn" : "Người thuê xác nhận đã nhận tiền hoàn",
          at: refund?.tenantConfirmedAt ?? null,
          note: role === "tenant" ? "Xem bill và bấm “Đã nhận được tiền”" : "Chờ người thuê xem bill và xác nhận",
        });
      // Phần 30% của chủ trọ: tạo lệnh rút → admin chuyển kèm bill → chủ trọ xác nhận
      if (role === "landlord" || role === "admin" || part === "owner") {
        pushCreateWithdrawal(`Chủ trọ tạo lệnh rút 30% còn lại · ${vnd(ownerShareAfterRefund(d.amountVnd))}`, withdrawal?.createdAt ?? null);
        steps.push({ label: "Admin chuyển 30% kèm bill", at: withdrawal?.status === "COMPLETED" ? withdrawal.processedAt : d.withdrawnAt });
        steps.push({ label: "Chủ trọ xác nhận đã nhận tiền", at: withdrawal?.ownerConfirmedAt ?? null, note: "Chờ chủ trọ xem bill và xác nhận" });
      }
    } else if (role === "tenant") {
      steps.push({ label: "Nhận phòng", at: d.releasedAt, note: d.releasedAt ? undefined : releaseNote.replace("Khi người thuê nhận phòng", "Bấm “Đã nhận phòng” khi vào ở") });
    } else {
      steps.push({ label: "Admin xác nhận đã nhận tiền, báo chủ trọ", at: d.adminConfirmedAt });
      steps.push({ label: "Giải ngân cho chủ trọ", at: d.releasedAt, note: releaseNote });
      pushCreateWithdrawal("Chủ trọ tạo lệnh rút tiền", withdrawal?.createdAt ?? (d.withdrawnAt ? d.releasedAt : null));
      steps.push({
        label: "Admin chuyển tiền kèm bill",
        at: withdrawal?.status === "COMPLETED" ? withdrawal.processedAt : d.withdrawnAt,
      });
      steps.push({ label: "Chủ trọ xác nhận đã nhận tiền", at: withdrawal?.ownerConfirmedAt ?? null });
    }
  }

  // Bước đầu tiên chưa xong = bước đang chờ
  const current = steps.findIndex((s) => !s.at && !s.failed);
  return (
    <ol>
      {steps.map((s, i) => {
        const done = !!s.at && !s.failed;
        const waiting = i === current;
        const last = i === steps.length - 1;
        return (
          <li key={i} className="relative flex items-start gap-3 pb-4 last:pb-0">
            {!last && (
              <span className={cn("absolute left-[9px] top-6 bottom-0 w-0.5 rounded-full", done ? "bg-emerald-500" : "bg-zinc-200 dark:bg-zinc-700")} />
            )}
            <span className="relative z-1 mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-50 dark:bg-zinc-800">
              {s.failed ? (
                <XCircle className="h-5 w-5 text-rose-500" />
              ) : done ? (
                <CheckCircle2 className="h-5 w-5 text-white fill-emerald-500" />
              ) : waiting ? (
                <Clock className="h-5 w-5 text-amber-500" />
              ) : (
                <Circle className="h-5 w-5 text-zinc-300 dark:text-zinc-600" />
              )}
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  "text-[13px] font-semibold",
                  s.failed ? "text-rose-600 dark:text-rose-400" : done ? "text-zinc-900 dark:text-white" : waiting ? "text-amber-700 dark:text-amber-300" : "text-zinc-400",
                )}
              >
                {s.label}
              </p>
              <p className="text-[11.5px] text-zinc-400">
                {done ? dt(s.at!) : s.failed ? [s.at && dt(s.at), s.note && `Lý do: ${s.note}`].filter(Boolean).join(" · ") : waiting ? (s.note ?? "Đang chờ") : "Chưa đến"}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
};

/** Hộp khai Tài khoản nhận tiền mở ngay tại chỗ (không rời trang đang xem đơn) */
const BankDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) => {
  const { user } = useAuth();
  return <EditBankAccountDialog open={open} onOpenChange={onOpenChange} current={null} suggestedHolder={user?.name ?? ""} />;
};

/** Nhắc người thuê khai Tài khoản nhận tiền: admin chuyển tiền hoàn về tài khoản này */
const BankReminder = ({ compact = false, children }: { compact?: boolean; children?: ReactNode }) => {
  const bank = useBankAccount();
  const [open, setOpen] = useState(false);
  if (!bank.isSuccess || bank.data) return null;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 px-3.5 py-2.5 text-[12.5px] text-amber-800 dark:text-amber-300",
        !compact && "mb-4",
      )}
    >
      <span>
        {children ?? (
          <>
            Bạn chưa khai <b>Tài khoản nhận tiền</b>. Nếu yêu cầu hoàn cọc, admin cần tài khoản này để chuyển khoản trả bạn.
          </>
        )}
      </span>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="font-bold underline underline-offset-2 text-amber-900 dark:text-amber-200 cursor-pointer"
      >
        Khai ngay
      </button>
      <BankDialog open={open} onOpenChange={setOpen} />
    </div>
  );
};

/**
 * mode: deposit (đơn cọc) · refund (đơn đang/đã hoàn) · all (mọi trạng thái — trang admin).
 * role admin: dữ liệu GET /admin/deposits, nút "Xác nhận đã nhận tiền" (HAND_OVER).
 */
export const DepositTable = ({
  mode,
  role,
  onGoTab,
  listingId,
}: {
  mode: "deposit" | "refund" | "all";
  role: Role;
  /** Chỉ hiện đơn của một tin (trang Sản phẩm của chủ trọ) */
  listingId?: string;
  /** Admin: mở tab Hoàn cọc / Rút tiền để xử lý (bảng này chỉ để xem) */
  onGoTab?: (tab: "refund" | "withdraw") => void;
}) => {
  const mine = useMyDeposits(role !== "admin");
  const adminAll = useAdminDeposits(role === "admin");
  const q = role === "admin" ? adminAll : mine;
  const myWithdrawals = useMyWithdrawals(role === "landlord");
  // Admin cũng cần lệnh rút để các bước (admin chuyển tiền, chủ trọ xác nhận) hiện đúng
  const adminWithdrawals = useAdminWithdrawals(role === "admin");
  const withdrawals = role === "admin" ? adminWithdrawals : myWithdrawals;
  // Người thuê: yêu cầu hoàn (mới nhất trước) → trạng thái, lý do từ chối, bill
  const myRefunds = useMyRefunds(role === "tenant");
  const adminRefunds = useAdminRefunds(role === "admin");
  const refundData = role === "admin" ? adminRefunds.data : myRefunds.data;
  const refundByDeposit = useMemo(() => {
    const m = new Map<string, RefundRequest>();
    for (const r of refundData ?? []) if (r.requesterType === "TENANT" && !m.has(r.depositId)) m.set(r.depositId, r);
    return m;
  }, [refundData]);
  // Các lần bị từ chối trước yêu cầu mới nhất (cũ → mới), để các bước giữ lịch sử
  const rejectedByDeposit = useMemo(() => {
    const m = new Map<string, RefundRequest[]>();
    for (const r of refundData ?? []) {
      if (r.requesterType !== "TENANT" || r.status !== "REJECTED" || refundByDeposit.get(r.depositId)?.id === r.id) continue;
      m.set(r.depositId, [r, ...(m.get(r.depositId) ?? [])]);
    }
    return m;
  }, [refundData, refundByDeposit]);
  const showRefundCol = role === "tenant" && mode === "refund";
  const handOver = useHandOverDeposit();
  const moveIn = useConfirmMoveIn();
  const refund = useRequestRefund();
  const ack = useAcknowledgeDeposit();
  const withdraw = useCreateWithdrawal();
  const { blocked: restricted } = useLandlordRestricted();

  // Người thuê vẫn thấy đơn WITHDRAWN (chủ trọ đã rút tiền) — hiển thị là "Đã nhận phòng" qua viewStatus
  const tabStatuses = mode === "deposit" ? DEPOSIT_TAB_STATUSES : mode === "refund" ? REFUND_TAB_STATUSES : ALL_STATUSES;
  // Tab hoàn: kể cả đơn bị admin từ chối hoàn (đơn quay về trạng thái cũ nhưng vẫn có yêu cầu hoàn)
  const base = useMemo(
    () =>
      (q.data ?? []).filter(
        (d) =>
          (!listingId || d.listingId === listingId) &&
          (tabStatuses.includes(d.status) || (mode === "refund" && refundByDeposit.has(d.id))),
      ),
    [q.data, tabStatuses, mode, refundByDeposit, listingId],
  );
  // Lọc theo đúng nhãn trạng thái đang hiện trong bảng
  const [status, setStatus] = useState<string>("all");
  const [sort, setSort] = useState<DepositSort>("newest");
  const [kw, setKw] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);


  const withdrawnIds = new Set((withdrawals.data ?? []).filter((w) => w.status !== "FAILED").map((w) => w.depositId));
  const gridCols =
    role === "landlord" || showRefundCol
      ? "@4xl:grid-cols-[92px_minmax(0,1fr)_104px_92px_196px_200px_44px]"
      : role === "admin"
        ? "@4xl:grid-cols-[96px_minmax(0,1fr)_120px_100px_200px_44px]"
        : "@4xl:grid-cols-[100px_1fr_130px_120px_150px_44px]";
  const withdrawalByDeposit = new Map((withdrawals.data ?? []).filter((w) => w.status !== "FAILED").map((w) => [w.depositId, w]));
  // Lệnh rút bị từ chối gần nhất của mỗi đơn (danh sách đã xếp mới nhất trước)
  const failedWithdrawalByDeposit = new Map<string, Withdrawal>();
  for (const w of withdrawals.data ?? []) if (w.status === "FAILED" && !failedWithdrawalByDeposit.has(w.depositId)) failedWithdrawalByDeposit.set(w.depositId, w);

  const amountOf = (d: RentalDeposit) =>
    mode === "refund" ? refundShare(d.amountVnd) : role === "landlord" && d.status === "REFUNDED" ? ownerShareAfterRefund(d.amountVnd) : d.amountVnd;

  const allRows: TableRow[] = base.map((d) => ({ d, key: d.id }));

  /** Nhãn trạng thái thật sự hiện trên dòng (kể cả bị từ chối, phần 70%/30%, tiến độ rút 30%) */
  const pillOf = ({ d, part }: TableRow): PillOverride | undefined => {
    const canW = role === "landlord" && (d.status === "RELEASED" || d.status === "REFUNDED") && !withdrawnIds.has(d.id);
    const failedW = canW ? failedWithdrawalByDeposit.get(d.id) : undefined;
    const lastRefund = role === "tenant" ? refundByDeposit.get(d.id) : undefined;
    const activeW = withdrawalByDeposit.get(d.id);
    if (failedW) return { label: "Lệnh rút bị từ chối", tone: "rose" };
    if (lastRefund?.status === "REJECTED" && d.status === "PAID") return { label: "Bị từ chối hoàn", tone: "rose" };
    if (role === "admin" && !part) {
      const v = adminPayoutPill(d, refundByDeposit.get(d.id), activeW, failedWithdrawalByDeposit.get(d.id));
      if (v) return v;
    }
    if (role === "landlord" && d.status === "REFUNDED") {
      // Đơn đã hoàn: BE vẫn để REFUNDED sau khi chuyển 30% (chỉ ghi withdrawn_at) → nhãn theo lệnh rút
      if (activeW?.ownerConfirmedAt) return { label: "Đã nhận 30%", tone: "emerald" };
      if (activeW?.status === "COMPLETED" || d.withdrawnAt) return { label: "Admin đã chuyển 30%", tone: "amber" };
      if (activeW?.status === "PENDING") return { label: "Chờ admin chuyển 30%", tone: "amber" };
    }
    return undefined;
  };
  const labelOfRow = (row: TableRow) => pillOf(row)?.label ?? labelOf(viewStatus(row.d.status, role), role, row.d);
  const amountOfRow = ({ d, part }: TableRow) =>
    part === "tenant" ? refundShare(d.amountVnd) : part === "owner" ? ownerShareAfterRefund(d.amountVnd) : amountOf(d);
  /** Dòng cần người xem làm gì đó (để sắp "Cần xử lý trước") */
  const needsAction = ({ d }: TableRow) =>
    hasDepositPageAction(d) || (role === "landlord" && (d.status === "RELEASED" || d.status === "REFUNDED") && !withdrawnIds.has(d.id));

  // Mọi trạng thái bảng này có thể hiện (theo vai trò + tab), luôn đủ trên bộ lọc dù chưa có đơn nào
  const statusOptions = possibleLabels(role, tabStatuses);
  const k = kw.trim().toLowerCase();
  const list = allRows
    .filter(
      (row) =>
        (status === "all" || labelOfRow(row) === status) &&
        (!k || row.d.listingTitle.toLowerCase().includes(k) || shortId(row.d.id).toLowerCase().includes(k)),
    )
    .sort((a, b) => {
      if (sort === "amountDesc") return amountOfRow(b) - amountOfRow(a);
      if (sort === "amountAsc") return amountOfRow(a) - amountOfRow(b);
      if (sort === "oldest") return a.d.createdAt.localeCompare(b.d.createdAt);
      if (sort === "todo" && needsAction(a) !== needsAction(b)) return needsAction(a) ? -1 : 1;
      return b.d.createdAt.localeCompare(a.d.createdAt);
    });
  const p = useTablePaging(list, `${status}|${kw}|${sort}`);

  const bank = useBankAccount(role !== "admin");
  // Chưa khai tài khoản nhận tiền → người thuê không gửi được yêu cầu hoàn (admin không có nơi chuyển)
  const noBank = bank.isSuccess && !bank.data;
  // "Khai ngay" mở hộp khai tài khoản ngay trên trang (trước đây cuộn tới / chuyển sang trang có #bank-account,
  // người thuê bị đưa nhầm sang trang của chủ trọ)
  const [bankOpen, setBankOpen] = useState(false);
  const warnNoBank = () =>
    toast.warning("Chưa khai tài khoản nhận tiền", {
      description:
        role === "tenant"
          ? "Khai tài khoản ngân hàng để admin chuyển tiền hoàn cọc về cho bạn, rồi gửi lại yêu cầu."
          : "Khai tài khoản ngân hàng để admin chuyển tiền cọc về cho bạn, rồi bấm Yêu cầu rút tiền lại.",
      action: { label: "Khai ngay", onClick: () => setBankOpen(true) },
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
      if (kind === "refund") {
        if (noBank) throw new Error("Chưa khai tài khoản nhận tiền");
        await refund.mutateAsync(d.id);
      }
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


  return (
    // @container: bảng chỉ chuyển sang dạng nhiều cột khi khung chứa đủ rộng (≥ 56rem), không theo bề rộng màn hình
    <div className="@container min-w-0">
      {role !== "admin" && <BankDialog open={bankOpen} onOpenChange={setBankOpen} />}
      {mode === "refund" && role === "tenant" && <BankReminder />}

      <Toolbar>
        <SearchBox value={kw} onChange={setKw} />
        <CustomSelect
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "Tất cả trạng thái" },
            ...statusOptions.map((l) => ({ value: l, label: l })),
          ]}
        />
        <CustomSelect value={sort} onChange={(v) => setSort(v as DepositSort)} options={DEPOSIT_SORT_OPTIONS} />
        <CustomSelect options={PAGE_SIZE_OPTIONS} value={String(p.pageSize)} onChange={(v) => p.setPageSize(Number(v))} />
      </Toolbar>

      <div className={cn("hidden @4xl:grid gap-4 px-1 pb-3 text-[12px] font-medium text-zinc-400 border-b border-zinc-100 dark:border-zinc-800", gridCols)}>
        <span>Mã đơn</span>
        <span>Bất động sản</span>
        <span className="text-right">{mode === "refund" ? "Số tiền hoàn" : "Tiền cọc"}</span>
        <span>Ngày tạo</span>
        <span>Trạng thái</span>
        {role === "landlord" && <span>Thao tác</span>}
        {showRefundCol && <span>Tiền hoàn về</span>}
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
          {p.pageItems.map((row) => {
            const { d, part, key } = row;
            const open = expanded === key;
            const acts = d.allowedActions;
            const canWithdraw = role === "landlord" && (d.status === "RELEASED" || d.status === "REFUNDED") && !withdrawnIds.has(d.id);
            const failedW = canWithdraw ? failedWithdrawalByDeposit.get(d.id) : undefined;
            const pillOverride = pillOf(row);
            return (
              <li key={key} className="border-b border-zinc-100 dark:border-zinc-800">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setExpanded(open ? null : key)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setExpanded(open ? null : key);
                    }
                  }}
                  className={cn("w-full grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-1 py-3.5 text-left cursor-pointer group", gridCols)}
                >
                  <span className="text-[12.5px] font-mono font-semibold text-zinc-500">#{shortId(d.id)}</span>
                  <span className="col-span-2 @4xl:col-span-1 min-w-0 order-last @4xl:order-0">
                    <span className="block text-[13px] font-semibold text-zinc-900 dark:text-white truncate">{d.listingTitle}</span>
                    {part && (
                      <span className="mt-0.5 flex items-center gap-1 text-[11.5px] text-zinc-500 dark:text-zinc-400">
                        {part === "tenant" ? <Undo2 className="w-3 h-3" /> : <Banknote className="w-3 h-3" />}
                        {part === "tenant" ? "Hoàn 70% cho người thuê" : "Chuyển 30% cho chủ trọ"}
                      </span>
                    )}
                    {d.status === "PENDING_PAYMENT" && remaining(d.expiresAt) && (
                      <span className="flex items-center gap-1 text-[11.5px] text-amber-600 dark:text-amber-400">
                        <Clock className="w-3 h-3" /> Còn {remaining(d.expiresAt)} để thanh toán
                      </span>
                    )}
                    {d.movedOutAt ? (
                      <span className="flex items-center gap-1 text-[11.5px] text-zinc-500 dark:text-zinc-400">
                        <LogOut className="w-3 h-3" /> Đã trả phòng · {dt(d.movedOutAt)}
                      </span>
                    ) : (
                      d.moveOutRequestedAt && (
                        <span className="flex items-center gap-1 text-[11.5px] font-medium text-amber-600 dark:text-amber-400">
                          <LogOut className="w-3 h-3" /> {role === "landlord" ? "Người thuê yêu cầu trả phòng — xác nhận ở trang Sản phẩm" : role === "tenant" ? "Bạn đã yêu cầu trả phòng" : "Người thuê yêu cầu trả phòng"} · {dt(d.moveOutRequestedAt)}
                        </span>
                      )
                    )}
                    {role === "tenant" && acts.includes("REQUEST_REFUND") && remaining(d.refundDeadlineAt) && (
                      <span className={cn("flex items-center gap-1 text-[11.5px]", noBank ? "text-zinc-400 dark:text-zinc-500" : "text-zinc-500 dark:text-zinc-400")}>
                        <Undo2 className="w-3 h-3" />
                        {noBank ? "Khai tài khoản ngân hàng để yêu cầu hoàn" : "Có thể yêu cầu hoàn 70%"} · còn {remaining(d.refundDeadlineAt)}
                      </span>
                    )}
                  </span>
                  <span className="hidden @4xl:block text-right">
                    <span className="block text-[13.5px] font-bold tabular-nums text-zinc-900 dark:text-white">
                      {vnd(part === "tenant" ? refundShare(d.amountVnd) : part === "owner" ? ownerShareAfterRefund(d.amountVnd) : amountOf(d))}
                    </span>
                    {part && <span className="block text-[11px] leading-tight text-zinc-400">{part === "tenant" ? "70%" : "30%"} của cọc {vnd(d.amountVnd)}</span>}
                    {role === "landlord" && d.status === "REFUNDED" && (
                      <span className="block text-[11px] leading-tight text-zinc-400" title={`Cọc ${vnd(d.amountVnd)} − hoàn khách 70% ${vnd(refundShare(d.amountVnd))}`}>
                        30% còn lại · cọc <span className="line-through tabular-nums">{vnd(d.amountVnd)}</span>
                      </span>
                    )}
                  </span>
                  <span className="hidden @4xl:block text-[12.5px] text-zinc-500 tabular-nums">{dt(d.createdAt).split(" ").pop()}</span>
                  <span className="hidden @4xl:block">
                    <StatusPill status={d.status} role={role} d={d} override={pillOverride} />
                  </span>
                  {role === "landlord" && (
                    <span className="col-span-2 @4xl:col-span-1 order-last @4xl:order-0">
                      <WithdrawCell d={d} withdrawal={withdrawalByDeposit.get(d.id)} failed={failedWithdrawalByDeposit.get(d.id)} onWithdraw={() => requestWithdraw(d)} />
                    </span>
                  )}
                  {showRefundCol && (
                    <span className="col-span-2 @4xl:col-span-1 order-last @4xl:order-0">
                      {refundByDeposit.get(d.id) ? (
                        <RefundStatusCell
                          r={refundByDeposit.get(d.id)!}
                          title={d.listingTitle}
                          canRetry={acts.includes("REQUEST_REFUND")}
                          noBank={noBank}
                          onRetry={() => setPending({ kind: "refund", d })}
                        />
                      ) : (
                        <span className="text-[12px] text-zinc-400">—</span>
                      )}
                    </span>
                  )}
                  <span className="flex items-center gap-2 justify-end">
                    <span className="@4xl:hidden">
                      <StatusPill status={d.status} role={role} d={d} override={pillOverride} />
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
                      {role === "tenant" && acts.includes("REQUEST_REFUND") && noBank && (
                        <div className="md:col-span-2">
                          <BankReminder compact>
                            Bạn chưa khai <b>Tài khoản nhận tiền</b> nên chưa gửi được yêu cầu hoàn 70%. Khai xong là nút Yêu cầu hoàn mở lại.
                          </BankReminder>
                        </div>
                      )}
                      <Milestones
                        d={d}
                        role={role}
                        withdrawal={withdrawalByDeposit.get(d.id)}
                        failedWithdrawal={failedWithdrawalByDeposit.get(d.id)}
                        refund={refundByDeposit.get(d.id)}
                        rejectedRefunds={rejectedByDeposit.get(d.id)}
                        part={part}
                      />
                      <div className="space-y-3">
                        <div className="rounded-xl bg-white dark:bg-zinc-900 p-3.5">
                          <p className="text-[11.5px] text-zinc-400">{part === "tenant" ? "Hoàn người thuê 70%" : part === "owner" ? "Chủ trọ nhận 30%" : "Tiền cọc"}</p>
                          <p
                            className={cn(
                              "text-[20px] font-black tabular-nums",
                              part === "tenant" ? "text-rose-600 dark:text-rose-400" : part === "owner" ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-900 dark:text-white",
                            )}
                          >
                            {vnd(part === "tenant" ? refundShare(d.amountVnd) : part === "owner" ? ownerShareAfterRefund(d.amountVnd) : d.amountVnd)}
                          </p>
                          {part && <p className="text-[11.5px] text-zinc-400">Trên tiền cọc {vnd(d.amountVnd)}</p>}
                          {mode === "refund" && <p className="text-[12px] text-zinc-500">Hoàn 70%: {vnd(amountOf(d))}</p>}
                          {role !== "tenant" && (d.status === "REFUND_REQUESTED" || d.status === "REFUNDED") && (
                            <div className="mt-2.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
                              {/* Tiền cọc chia cho 2 bên nhận (ví trung gian không giữ lại gì) — thanh tỉ lệ 70/30 */}
                              <p className="text-[11px] text-zinc-400">Tiền cọc được chia</p>
                              <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                                <span className="bg-zinc-900 dark:bg-white" style={{ width: "70%" }} />
                                <span className="bg-zinc-400 dark:bg-zinc-500" style={{ width: "30%" }} />
                              </div>
                              <dl className="mt-2 space-y-1 text-[12px]">
                                <div className="flex items-center justify-between gap-2">
                                  <dt className="flex items-center gap-1.5 text-zinc-500">
                                    <span className="h-2 w-2 rounded-full bg-zinc-900 dark:bg-white" /> Người thuê nhận 70%
                                  </dt>
                                  <dd className="font-semibold tabular-nums text-zinc-900 dark:text-white">{vnd(refundShare(d.amountVnd))}</dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <dt className="flex items-center gap-1.5 text-zinc-500">
                                    <span className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500" /> {role === "landlord" ? "Bạn nhận 30%" : "Chủ trọ nhận 30%"}
                                  </dt>
                                  <dd className="font-semibold tabular-nums text-zinc-900 dark:text-white">{vnd(ownerShareAfterRefund(d.amountVnd))}</dd>
                                </div>
                              </dl>
                            </div>
                          )}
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
                            <>
                              <ActionBtn
                                danger
                                disabled={noBank}
                                title={noBank ? "Khai tài khoản nhận tiền ở trang Tài khoản trước khi yêu cầu hoàn" : undefined}
                                onClick={() => setPending({ kind: "refund", d })}
                              >
                                <Undo2 className="w-3.5 h-3.5" /> {refundByDeposit.get(d.id)?.status === "REJECTED" ? "Yêu cầu hoàn lại 70%" : "Yêu cầu hoàn 70%"}
                                {remaining(d.refundDeadlineAt) && (
                                  <span className="inline-flex items-center gap-1 font-medium tabular-nums opacity-80">
                                    · <Clock className="w-3 h-3" /> {remaining(d.refundDeadlineAt)}
                                  </span>
                                )}
                              </ActionBtn>
                            </>
                          )}
                          {acts.includes("HAND_OVER") && <ActionBtn primary onClick={() => setPending({ kind: "handover", d })}>Xác nhận đã nhận tiền</ActionBtn>}
                          {canWithdraw && (
                            <ActionBtn primary disabled={restricted} title={restricted ? RESTRICTED_HINT : undefined} onClick={() => requestWithdraw(d)}>
                              <Banknote className="w-3.5 h-3.5" />
                              {failedW
                                ? "Tạo lệnh rút lại"
                                : d.status === "REFUNDED"
                                  ? `Yêu cầu rút 30% · ${vnd(ownerShareAfterRefund(d.amountVnd))}`
                                  : "Yêu cầu rút tiền"}
                            </ActionBtn>
                          )}
                          {role === "landlord" && d.status === "PAID" && !withdrawalByDeposit.has(d.id) && <LockedWithdrawButton d={d} block />}
                          {onGoTab && (d.status === "REFUND_REQUESTED" || d.status === "REFUNDED") && (
                            <ActionBtn primary={pillOverride?.label === "Chờ hoàn 70% người thuê"} onClick={() => onGoTab("refund")}>
                              <Undo2 className="w-3.5 h-3.5" /> Xem ở tab Hoàn cọc
                            </ActionBtn>
                          )}
                          {onGoTab && withdrawalByDeposit.has(d.id) || (onGoTab && failedWithdrawalByDeposit.has(d.id)) ? (
                            <ActionBtn primary={withdrawalByDeposit.get(d.id)?.status === "PENDING"} onClick={() => onGoTab!("withdraw")}>
                              <Banknote className="w-3.5 h-3.5" /> Xem ở tab Rút tiền
                            </ActionBtn>
                          ) : null}
                          {role === "tenant" && (
                          <Link href={`/properties/${d.listingId}`} className="h-9 rounded-lg bg-zinc-200/70 dark:bg-zinc-700 text-[12.5px] font-semibold text-zinc-900 dark:text-white flex items-center justify-center gap-1.5 no-underline hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-zinc-900 transition-colors">
                            Xem tin đăng <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                          )}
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
          title={
            pending.kind === "withdraw" && pending.d.status === "REFUNDED" ? "Rút 30% tiền cọc còn lại?" : CONFIRM[pending.kind].title
          }
          description={
            <>
              <span className="font-semibold text-zinc-800 dark:text-zinc-100">{pending.d.listingTitle}</span> ·{" "}
              {vnd(
                pending.kind === "refund"
                  ? refundShare(pending.d.amountVnd)
                  : pending.kind === "withdraw" && pending.d.status === "REFUNDED"
                    ? ownerShareAfterRefund(pending.d.amountVnd)
                    : pending.d.amountVnd,
              )}
              <br />
              {pending.kind === "withdraw" && pending.d.status === "REFUNDED"
                ? `Người thuê đã được hoàn 70% (${vnd(refundShare(pending.d.amountVnd))}). Admin sẽ chuyển 30% còn lại về Tài khoản nhận tiền của bạn.`
                : CONFIRM[pending.kind].desc}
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

const ActionBtn = ({
  children,
  onClick,
  primary,
  danger,
  disabled,
  title,
}: {
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  title?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={title}
    className={cn(
      "h-9 rounded-lg text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent",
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
      sign > 0 ? MONEY_CLS.in : sign < 0 ? MONEY_CLS.out : MONEY_CLS.none,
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
  const [sort, setSort] = useState<DepositSort>("newest");
  const list = useMemo(() => {
    const k = kw.trim().toLowerCase();
    return base
      .filter(
        (t) =>
          (type === "all" || t.type === type) &&
          (!k || t.title?.toLowerCase().includes(k) || (t.depositId && shortId(t.depositId).toLowerCase().includes(k))),
      )
      .sort((a, b) =>
        sort === "amountDesc"
          ? b.amountVnd - a.amountVnd
          : sort === "amountAsc"
            ? a.amountVnd - b.amountVnd
            : sort === "oldest"
              ? a.createdAt.localeCompare(b.createdAt)
              : b.createdAt.localeCompare(a.createdAt),
      );
  }, [base, type, kw, sort]);
  const p = useTablePaging(list, `${type}|${kw}|${sort}`);
  // Chỉ các loại giao dịch đang có trong danh sách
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
        <CustomSelect
          value={sort}
          onChange={(v) => setSort(v as DepositSort)}
          options={DEPOSIT_SORT_OPTIONS.filter((o) => o.value !== "todo")}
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
