"use client";

import { RefreshButton } from "@/components/common/RefreshButton";
import { useMemo, useState } from "react";
import { Search, X, Upload, FileCheck2, Loader2, Landmark, Wallet, Hourglass, ArrowUpRight, ArrowDownLeft, CheckCircle2, Circle, Copy, QrCode } from "lucide-react";
import { transferNote } from "@/features/payments/lib/vietqr";
import { buildLedger } from "@/features/payments/lib/ledger";
import Link from "next/link";
import { Dialog } from "@/components/ui/dialog";
import { toast, toastError } from "@/lib/toast";
import { CustomSelect } from "@/components/ui/select";
import { ReceiptButton } from "@/features/payments/components/ReceiptViewer";
import { ApiError } from "@/lib/axios";
import { useAdminDeposits, type RentalDeposit } from "@/features/rental/api/rental.api";
import {
  useAdminPayoutDetail,
  useAdminRefunds,
  useAdminWallet,
  useAdminWithdrawals,
  usePayoutAction,
  type RefundRequest,
  type Withdrawal,
} from "@/features/payments/api/payments.api";
import { MONEY_CLS, TONE_CLS, dt, shortId, vnd } from "@/features/rental/lib/labels";
import { ListState, StatusPill } from "@/features/rental/components/RentalUi";
import { DepositTable, PAGE_SIZE_OPTIONS, Pagination } from "@/features/rental/components/PaymentTable";
import { useTablePaging } from "@/hooks/useTablePaging";
import { Empty, PageHeader, Tabs, btnDanger, btnGhost, btnPrimary, labelCls, panel } from "@/features/admin/components/AdminUi";
import { cn } from "@/lib/utils";

type TabKey = "refund" | "withdraw" | "all" | "wallet";

// ─── Hộp thoại xử lý rút tiền / hoàn cọc ────────────────────────────────────
type PayoutDialogState =
  | { kind: "withdrawals"; op: "complete" | "fail"; item: Withdrawal }
  | { kind: "refund-requests"; op: "complete" | "reject" | "fail"; item: RefundRequest };

const PAYOUT_META = {
  "withdrawals:complete": { title: "Chuyển tiền cọc cho chủ trọ", confirm: "Xác nhận đã chuyển tiền", file: true },
  "withdrawals:fail": { title: "Từ chối lệnh rút của chủ trọ", confirm: "Từ chối lệnh rút", danger: true },
  "refund-requests:complete": { title: "Hoàn tiền cọc cho người thuê", confirm: "Xác nhận đã chuyển tiền", file: true },
  "refund-requests:reject": { title: "Từ chối yêu cầu hoàn", confirm: "Từ chối yêu cầu", danger: true },
  "refund-requests:fail": { title: "Chuyển khoản hoàn thất bại", confirm: "Đánh dấu thất bại", danger: true },
} as const;

/** Tiêu đề toast sau khi xử lý xong (thì quá khứ) */
const DONE_TITLE: Record<string, string> = {
  "withdrawals:complete": "Chuyển tiền cho chủ trọ thành công",
  "withdrawals:fail": "Từ chối lệnh rút thành công",
  "refund-requests:complete": "Hoàn tiền cho người thuê thành công",
  "refund-requests:reject": "Từ chối yêu cầu hoàn thành công",
};

const PayoutDialog = ({
  state,
  title,
  onClose,
  refundOf,
  depositVnd,
}: {
  state: PayoutDialogState;
  title?: string;
  onClose: () => void;
  /** Lệnh rút của đơn đã hoàn 70% cho người thuê */
  refundOf?: RefundRequest;
  depositVnd?: number;
}) => {
  const meta = PAYOUT_META[`${state.kind}:${state.op}` as keyof typeof PAYOUT_META];
  const needsFile = "file" in meta && meta.file;
  const detail = useAdminPayoutDetail(state.kind, state.item.id);
  const action = usePayoutAction();
  const [file, setFile] = useState<File | null>(null);
  const [reason, setReason] = useState("");

  const submit = async () => {
    try {
      if (state.op === "complete") {
        if (!file) return;
        await action.mutateAsync({ kind: state.kind, op: "complete", id: state.item.id, receipt: file } as never);
      } else {
        await action.mutateAsync({ kind: state.kind, op: state.op, id: state.item.id, reason: reason.trim() } as never);
      }
      // Thao tác của admin đã thành công (kể cả từ chối) → toast xanh, tiêu đề nói rõ đã làm gì
      toast.success(DONE_TITLE[`${state.kind}:${state.op}`] ?? meta.confirm, {
        description: `Lệnh #${shortId(state.item.id)}${reason.trim() ? ` · Lý do: ${reason.trim()}` : ""}`,
      });
      onClose();
    } catch (err) {
      // BR-17: mỗi bill (nhận diện theo nội dung tệp) chỉ dùng cho một lệnh chuyển
      if (err instanceof ApiError && err.code === "PAYMENT_RECEIPT_ALREADY_USED") {
        setFile(null);
        toast.error("Không được dùng lại ảnh bill của lệnh chuyển khác", {
          description: "Mỗi lần chuyển khoản cần ảnh bill riêng của chính giao dịch đó. Tải lên bill của lần chuyển này.",
        });
        return;
      }
      toastError(err, "Không xử lý được");
    }
  };

  const bank = detail.data?.bankAccount;
  // Chưa khai tài khoản → không có nơi để chuyển: chặn xác nhận chuyển tiền (từ chối / thất bại vẫn làm được)
  const noBank = state.op === "complete" && (detail.isLoading || !bank);
  const recipientId = state.kind === "withdrawals" ? state.item.ownerId : state.item.tenantId;
  const note = transferNote(`SmartEstate ${state.kind === "withdrawals" ? "rut coc" : "hoan coc"} ${shortId(state.item.id)}`);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} className="max-w-xl">
      <div className="border-b border-border px-6 py-5">
        <h2 className="text-[17px] font-semibold">{meta.title}</h2>
        <p className="mt-1 text-[12.5px] text-muted-foreground">
          Lệnh #{shortId(state.item.id)} · Đơn #{shortId(state.item.depositId)}
          {title && <> · {title}</>}
        </p>
      </div>
      <div className="space-y-4 px-6 py-5">
        <div className="rounded-2xl bg-background p-4">
          <p className="flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground">
            Chuyển cho {state.kind === "withdrawals" ? "chủ trọ" : "người thuê"}
            {state.kind === "withdrawals" && <WithdrawKind refund={!!refundOf} />}
          </p>
          <p className="mt-1 text-[24px] font-medium tabular-nums">{vnd(state.item.amountVnd)}</p>
          {refundOf && (
            <p className="mt-0.5 text-[12px] text-[#765A22] dark:text-[#DCC28E]">
              Đơn đã hoàn 70% cho người thuê ({vnd(refundOf.amountVnd)}) — chỉ chuyển 30% còn lại
              {depositVnd ? <> của tiền cọc {vnd(depositVnd)}</> : null}.
            </p>
          )}
          {detail.isLoading ? (
            <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tải tài khoản nhận…
            </p>
          ) : bank ? (
            <BankTransfer bank={bank} amountVnd={state.item.amountVnd} note={note} />
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-[#F4E1DB] px-3.5 py-3 text-[12.5px] text-[#86402F] dark:bg-[#3A211B] dark:text-[#E3AE9F]">
              <span className="min-w-0 flex-1">
                <b>{state.kind === "withdrawals" ? "Chủ trọ" : "Người thuê"} chưa khai tài khoản nhận tiền</b> — chưa chuyển được. Nhắn họ khai báo ở trang Tài khoản, lệnh sẽ chờ tới khi có tài khoản.
              </span>
              <Link href={`/admin/chat?with=${recipientId}`} className="h-8 shrink-0 rounded-full bg-[#86402F] px-3.5 text-[12px] font-semibold leading-8 text-white no-underline dark:bg-[#E3AE9F] dark:text-[#121212]">
                Nhắn tin
              </Link>
            </div>
          )}
        </div>

        {needsFile && noBank ? null : needsFile ? (
          <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed border-border px-4 py-6 text-center hover:border-foreground/40">
            <input
              type="file"
              accept="image/jpeg,image/png,application/pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file ? <FileCheck2 className="h-6 w-6 text-[#3E5638]" /> : <Upload className="h-6 w-6 text-muted-foreground" />}
            <span className="text-[13px] font-medium">{file ? file.name : "Tải ảnh bill chuyển khoản"}</span>
            <span className="text-[11.5px] text-muted-foreground">Ảnh JPEG/PNG hoặc PDF của chính lần chuyển này · mỗi bill chỉ dùng được cho một lệnh</span>
          </label>
        ) : (
          <div>
            <label className={labelCls}>Lý do *</label>
            <textarea
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                state.op === "reject"
                  ? "VD: Người thuê đã nhận phòng theo xác nhận của chủ trọ"
                  : state.kind === "withdrawals"
                    ? "VD: Sai tên chủ tài khoản — cập nhật lại tài khoản nhận tiền rồi tạo lệnh rút mới"
                    : "VD: Sai số tài khoản người nhận"
              }
              className="w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-[13.5px] outline-none focus:border-foreground"
            />
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
        <button type="button" onClick={onClose} className={btnGhost}>
          Hủy
        </button>
        <button
          type="button"
          disabled={action.isPending || (needsFile ? noBank || !file : reason.trim().length === 0)}
          onClick={submit}
          className={"danger" in meta && meta.danger ? btnDanger : btnPrimary}
        >
          {action.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {meta.confirm}
        </button>
      </div>
    </Dialog>
  );
};

/** Thông tin chuyển khoản để admin tự nhập vào app ngân hàng (người nhận chỉ khai số tài khoản) */
const BankTransfer = ({
  bank,
  amountVnd,
  note,
}: {
  bank: { bankName: string; accountNumber: string; accountHolder: string };
  amountVnd: number;
  note: string;
}) => {
  const copy = (v: string, label: string) => {
    void navigator.clipboard?.writeText(v);
    toast.success(`Đã chép ${label}`);
  };
  const rows = [
    { label: "Ngân hàng", value: bank.bankName },
    { label: "Số tài khoản", value: bank.accountNumber, mono: true, copy: true },
    { label: "Chủ tài khoản", value: bank.accountHolder, copy: true },
    { label: "Số tiền", value: String(amountVnd), shown: vnd(amountVnd), mono: true, copy: true },
    { label: "Nội dung", value: note, mono: true, copy: true },
  ];
  return (
    <dl className="mt-3 divide-y divide-border rounded-xl border border-border bg-card text-[12.5px]">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
          <dt className="text-muted-foreground">{r.label}</dt>
          <dd className={cn("flex min-w-0 items-center gap-2 font-semibold", r.mono && "font-mono tabular-nums")}>
            <span className="truncate">{r.shown ?? r.value}</span>
            {r.copy && (
              <button type="button" onClick={() => copy(r.value, r.label.toLowerCase())} className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer" aria-label={`Chép ${r.label}`}>
                <Copy className="h-3.5 w-3.5" />
              </button>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
};

/** Loại lệnh rút: tiền cọc đầy đủ hay 30% còn lại của đơn đã hoàn */
const WithdrawKind = ({ refund }: { refund: boolean }) =>
  refund ? (
    <span className={cn("inline-flex h-5 items-center rounded-md px-2 text-[10.5px] font-semibold", TONE_CLS.warning)}>
      Rút 30% · đơn đã hoàn
    </span>
  ) : (
    <span className={cn("inline-flex h-5 items-center rounded-md px-2 text-[10.5px] font-semibold", TONE_CLS.neutral)}>Rút tiền cọc</span>
  );

/** Điều kiện rút tiền của đơn (BE: đã giải ngân + admin đã xác nhận nhận tiền; đơn đã hoàn: chỉ cần đã hoàn) */
const WithdrawChecks = ({ d, refund }: { d?: RentalDeposit; refund?: RefundRequest }) => {
  if (!d) return null;
  // Đơn đã hoàn (BE: REFUNDED là đủ điều kiện rút phần còn lại): tiền cọc đã về ví + đã hoàn 70%.
  // Không cần bước "Admin xác nhận đã nhận tiền" — người thuê thường hủy trước khi admin kịp xác nhận,
  // và việc admin đã hoàn tiền cũng cho thấy tiền đã về ví.
  const checks = refund
    ? [
        { ok: !!d.paidAt, label: "Tiền cọc đã về ví qua payOS", at: d.paidAt },
        { ok: refund.status === "COMPLETED", label: `Đã hoàn 70% cho người thuê (${vnd(refund.amountVnd)})`, at: refund.processedAt },
      ]
    : [
        { ok: !!d.adminConfirmedAt, label: "Admin xác nhận đã nhận tiền", at: d.adminConfirmedAt },
        {
          ok: !!d.releasedAt,
          label: d.releaseTrigger === "AUTO" ? "Tự giải ngân sau 3 ngày" : "Người thuê xác nhận đã nhận phòng",
          at: d.releasedAt,
        },
      ];
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
      {checks.map((c) => (
        <li key={c.label} className={cn("flex items-center gap-1", c.ok ? "text-[#3E5638] dark:text-[#B7CCAD]" : "text-muted-foreground")}>
          {c.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
          {c.label}
          {c.at && <span className="text-muted-foreground">· {dt(c.at)}</span>}
        </li>
      ))}
    </ul>
  );
};

// ─── Trạng thái lệnh chi: gộp trạng thái lệnh + người nhận đã xác nhận nhận tiền chưa ─────────────
type PayoutView = { label: string; tone: "warning" | "success" | "danger" | "info"; note?: string };

const refundView = (r: RefundRequest): PayoutView =>
  // FAILED (dữ liệu cũ từ nút "Chuyển lỗi" đã bỏ): vẫn mở, xử lý như chờ hoàn
  r.status === "PENDING_ADMIN" || r.status === "FAILED"
    ? { label: "Chờ admin hoàn tiền", tone: "warning" }
    : r.status === "REJECTED"
      ? { label: "Đã từ chối hoàn", tone: "danger" }
      : r.tenantConfirmedAt
          ? { label: "Người thuê đã nhận tiền", tone: "success", note: `Xác nhận lúc ${dt(r.tenantConfirmedAt)}` }
          : { label: "Đã chuyển · chờ người thuê xác nhận", tone: "info", note: "Người thuê chưa bấm “Đã nhận được tiền”" };

const withdrawView = (w: Withdrawal): PayoutView =>
  w.status === "PENDING"
    ? { label: "Chờ admin chuyển", tone: "warning" }
    : w.status === "FAILED"
      ? { label: "Lệnh rút bị từ chối", tone: "danger", note: "Chủ trọ cần tạo lệnh rút mới" }
      : w.ownerConfirmedAt
        ? { label: "Chủ trọ đã nhận tiền", tone: "success", note: `Xác nhận lúc ${dt(w.ownerConfirmedAt)}` }
        : { label: "Đã chuyển · chờ chủ trọ xác nhận", tone: "info", note: "Chủ trọ chưa bấm “Đã nhận được tiền”" };

/** Tìm theo tên tin, mã lệnh, mã đơn (mã rút gọn 8 ký tự đầu, không phân biệt hoa thường) */
const matchKw = (kw: string, id: string, depositId: string, title?: string) => {
  const k = kw.trim().toLowerCase();
  return !k || (title ?? "").toLowerCase().includes(k) || shortId(id).toLowerCase().includes(k) || shortId(depositId).toLowerCase().includes(k);
};

/** Đủ các trạng thái trên bộ lọc (kể cả khi chưa có lệnh nào ở trạng thái đó) */
const REFUND_LABELS = [
  "Chờ admin hoàn tiền",
  "Đã chuyển · chờ người thuê xác nhận",
  "Người thuê đã nhận tiền",
  "Đã từ chối hoàn",
];
const WITHDRAW_LABELS = ["Chờ admin chuyển", "Đã chuyển · chờ chủ trọ xác nhận", "Chủ trọ đã nhận tiền", "Lệnh rút bị từ chối"];

const ReceivedStatus = ({ view }: { view: PayoutView }) => (
  <div className="flex flex-col items-start gap-1">
    <StatusPill label={view.label} tone={view.tone} />
    {view.note && <span className="text-[11px] text-muted-foreground">{view.note}</span>}
  </div>
);

type SortKey = "todo" | "newest" | "oldest" | "amountDesc" | "amountAsc";
const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "todo", label: "Cần xử lý trước" },
  { value: "newest", label: "Mới nhất" },
  { value: "oldest", label: "Cũ nhất" },
  { value: "amountDesc", label: "Số tiền cao → thấp" },
  { value: "amountAsc", label: "Số tiền thấp → cao" },
];
const sortPayouts = <T extends { createdAt: string; amountVnd: number }>(items: T[], key: SortKey, isTodo: (x: T) => boolean) =>
  [...items].sort((a, b) => {
    if (key === "amountDesc") return b.amountVnd - a.amountVnd;
    if (key === "amountAsc") return a.amountVnd - b.amountVnd;
    if (key === "oldest") return a.createdAt.localeCompare(b.createdAt);
    if (key === "todo" && isTodo(a) !== isTodo(b)) return isTodo(a) ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });

/** Lọc theo đúng các trạng thái đang có trong danh sách + sắp xếp */
const PayoutToolbar = ({
  filter,
  onFilter,
  labels,
  sort,
  onSort,
  pageSize,
  onPageSize,
  kw,
  onKw,
}: {
  filter: string;
  onFilter: (v: string) => void;
  labels: string[];
  sort: SortKey;
  onSort: (v: SortKey) => void;
  pageSize: number;
  onPageSize: (n: number) => void;
  kw: string;
  onKw: (v: string) => void;
}) => {

  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="flex h-10 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 focus-within:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus-within:border-white">
        <Search className="h-4 w-4 shrink-0 text-zinc-400" />
        <input
          value={kw}
          onChange={(e) => onKw(e.target.value)}
          placeholder="Tìm theo tên tin, mã lệnh hoặc mã đơn"
          className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-zinc-400"
        />
      </label>
      <CustomSelect
        value={filter}
        onChange={onFilter}
        options={[{ value: "all", label: "Tất cả trạng thái" }, ...labels.map((l) => ({ value: l, label: l }))]}
      />
      <CustomSelect value={sort} onChange={(v) => onSort(v as SortKey)} options={SORT_OPTIONS} />
      <CustomSelect value={String(pageSize)} onChange={(v) => onPageSize(Number(v))} options={PAGE_SIZE_OPTIONS} />
    </div>
  );
};

// ─── Trang ──────────────────────────────────────────────────────────────────
export const AdminDepositsPage = () => {
  const deposits = useAdminDeposits();
  const refunds = useAdminRefunds();
  const withdrawals = useAdminWithdrawals();
  const [tab, setTab] = useState<TabKey>("all");
  const [dialog, setDialog] = useState<PayoutDialogState | null>(null);

  const depositById = useMemo(() => new Map((deposits.data ?? []).map((d) => [d.id, d])), [deposits.data]);
  // Đơn đã hoàn 70% cho người thuê → lệnh rút của đơn đó chỉ là 30% còn lại
  const doneRefundByDeposit = useMemo(
    () => new Map((refunds.data ?? []).filter((r) => r.status === "COMPLETED").map((r) => [r.depositId, r])),
    [refunds.data],
  );
  const [refundFilter, setRefundFilter] = useState("all");
  const [refundKw, setRefundKw] = useState("");
  const [withdrawKw, setWithdrawKw] = useState("");
  const [refundSort, setRefundSort] = useState<SortKey>("todo");
  const [withdrawFilter, setWithdrawFilter] = useState("all");
  const [withdrawSort, setWithdrawSort] = useState<SortKey>("todo");
  const allRefunds = refunds.data ?? [];
  const allWithdrawals = withdrawals.data ?? [];
  const refundList = sortPayouts(
    allRefunds.filter(
      (r) => (refundFilter === "all" || refundView(r).label === refundFilter) && matchKw(refundKw, r.id, r.depositId, depositById.get(r.depositId)?.listingTitle),
    ),
    refundSort,
    (r) => r.status === "PENDING_ADMIN" || r.status === "FAILED",
  );
  const withdrawList = sortPayouts(
    allWithdrawals.filter(
      (w) => (withdrawFilter === "all" || withdrawView(w).label === withdrawFilter) && matchKw(withdrawKw, w.id, w.depositId, depositById.get(w.depositId)?.listingTitle),
    ),
    withdrawSort,
    (w) => w.status === "PENDING",
  );
  // Việc cần làm: hoàn chờ xử lý + hoàn chuyển lỗi (chuyển lại / từ chối); lệnh rút chờ chuyển
  const refundPage = useTablePaging(refundList, `${refundFilter}|${refundSort}|${refundKw}`);
  const withdrawPage = useTablePaging(withdrawList, `${withdrawFilter}|${withdrawSort}|${withdrawKw}`);
  const openRefunds = allRefunds.filter((r) => r.status === "PENDING_ADMIN" || r.status === "FAILED").length;
  const openWithdrawals = allWithdrawals.filter((w) => w.status === "PENDING").length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý đặt cọc"
        desc="Tiền cọc về ví qua payOS · chuyển tiền cho chủ trọ, hoàn cho người thuê và theo dõi ví trung gian"
        actions={
<RefreshButton />
        }
      />

      <Tabs<TabKey>
        value={tab}
        onChange={setTab}
        items={[
          {
            key: "all",
            label: "Tất cả đơn cọc",
            count: deposits.data?.length,
            // Đơn chờ "Xác nhận đã nhận tiền" — cùng điều kiện với số trên sidebar (useAdminDepositTodoCount)
            todo: deposits.data?.filter((d) => d.allowedActions.includes("HAND_OVER")).length,
          },
          { key: "refund", label: "Hoàn cọc", count: allRefunds.length, todo: openRefunds },
          { key: "withdraw", label: "Rút tiền", count: allWithdrawals.length, todo: openWithdrawals },
          { key: "wallet", label: "Ví & giao dịch" },
        ]}
      />

      {tab === "refund" && (
        <div className={cn(panel, "p-5")}>
        <PayoutToolbar
          filter={refundFilter}
          onFilter={setRefundFilter}
          labels={REFUND_LABELS}
          sort={refundSort}
          onSort={setRefundSort}
          pageSize={refundPage.pageSize}
          onPageSize={refundPage.setPageSize}
          kw={refundKw}
          onKw={setRefundKw}
        />
        <ListState loading={refunds.isLoading} error={refunds.error} onRetry={() => refunds.refetch()} empty={refundList.length === 0} emptyText={allRefunds.length ? "Không có yêu cầu nào khớp bộ lọc." : "Chưa có yêu cầu hoàn cọc."}>
          <ul className="divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
            {refundPage.pageItems.map((r) => {
              const dep = depositById.get(r.depositId);
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-1 py-4">
                  <div className="min-w-[240px] flex-1">
                    <p className="text-[14px] font-medium">{dep?.listingTitle ?? `Đơn #${shortId(r.depositId)}`}</p>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                      Lệnh #{shortId(r.id)} · {r.requesterType === "TENANT" ? "Người thuê yêu cầu (70%)" : "Hệ thống — tiền đến muộn (100%)"} · {dt(r.createdAt)}
                    </p>
                    {r.reason && <p className="mt-0.5 text-[12px] text-[#86402F] dark:text-[#E3AE9F]">Lý do: {r.reason}</p>}
                    {r.processedAt && <p className="mt-0.5 text-[12px] text-muted-foreground">Xử lý {dt(r.processedAt)}</p>}
                    {r.status === "COMPLETED" && r.receiptUrl && (
                      <ReceiptButton url={r.receiptUrl} title={`${dep?.listingTitle ?? `Đơn #${shortId(r.depositId)}`} · hoàn ${vnd(r.amountVnd)}`} />
                    )}
                  </div>
                  <p className="text-[17px] font-medium tabular-nums">{vnd(r.amountVnd)}</p>
                  <ReceivedStatus view={refundView(r)} />
                  {(r.status === "PENDING_ADMIN" || r.status === "FAILED") && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={btnPrimary} onClick={() => setDialog({ kind: "refund-requests", op: "complete", item: r })}>
                        <QrCode className="h-4 w-4" /> Chuyển tiền hoàn
                      </button>
                      {r.requesterType === "TENANT" && (
                        <button type="button" className={btnDanger} onClick={() => setDialog({ kind: "refund-requests", op: "reject", item: r })}>
                          <X className="h-4 w-4" /> Từ chối
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <Pagination p={refundPage} total={refundList.length} unit="yêu cầu" />
        </ListState>
        </div>
      )}

      {tab === "withdraw" && (
        <div className={cn(panel, "p-5")}>
        <PayoutToolbar
          filter={withdrawFilter}
          onFilter={setWithdrawFilter}
          labels={WITHDRAW_LABELS}
          sort={withdrawSort}
          onSort={setWithdrawSort}
          pageSize={withdrawPage.pageSize}
          onPageSize={withdrawPage.setPageSize}
          kw={withdrawKw}
          onKw={setWithdrawKw}
        />
        <ListState loading={withdrawals.isLoading} error={withdrawals.error} onRetry={() => withdrawals.refetch()} empty={withdrawList.length === 0} emptyText={allWithdrawals.length ? "Không có lệnh nào khớp bộ lọc." : "Chưa có lệnh rút tiền."}>
          <ul className="divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
            {withdrawPage.pageItems.map((w) => {
              const dep = depositById.get(w.depositId);
              const refundDone = doneRefundByDeposit.get(w.depositId);
              return (
                <li key={w.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-1 py-4">
                  <div className="min-w-[240px] flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-[14px] font-medium">
                      {dep?.listingTitle ?? `Đơn #${shortId(w.depositId)}`}
                      <WithdrawKind refund={!!refundDone} />
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[12px] text-muted-foreground">
                      <Landmark className="h-3.5 w-3.5" /> {w.bankSnapshot.bankName} ••{w.bankSnapshot.accountLast4} · {w.bankSnapshot.accountHolder}
                    </p>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                      Lệnh #{shortId(w.id)} · Chủ trọ #{shortId(w.ownerId)} · {dt(w.createdAt)}
                      {w.processedAt && <> · Xử lý {dt(w.processedAt)}</>}
                    </p>
                    {w.reason && <p className="mt-0.5 text-[12px] text-[#86402F] dark:text-[#E3AE9F]">Lý do: {w.reason}</p>}
                    <WithdrawChecks d={dep} refund={refundDone} />
                    {w.status === "COMPLETED" && w.receiptUrl && (
                      <ReceiptButton url={w.receiptUrl} title={`${dep?.listingTitle ?? `Đơn #${shortId(w.depositId)}`} · chuyển ${vnd(w.amountVnd)}`} />
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-[17px] font-medium tabular-nums">{vnd(w.amountVnd)}</p>
                    {refundDone && dep && (
                      <p className="text-[11.5px] tabular-nums text-muted-foreground">
                        Cọc {vnd(dep.amountVnd)} − hoàn {vnd(refundDone.amountVnd)}
                      </p>
                    )}
                  </div>
                  <ReceivedStatus view={withdrawView(w)} />
                  {w.status === "PENDING" && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={btnPrimary} onClick={() => setDialog({ kind: "withdrawals", op: "complete", item: w })}>
                        <QrCode className="h-4 w-4" /> Chuyển tiền
                      </button>
                      <button type="button" className={btnDanger} onClick={() => setDialog({ kind: "withdrawals", op: "fail", item: w })}>
                        <X className="h-4 w-4" /> Từ chối
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <Pagination p={withdrawPage} total={withdrawList.length} unit="lệnh rút" />
        </ListState>
        </div>
      )}

      {/* Toàn bộ đơn theo luồng thanh toán: lọc trạng thái, mở rộng xem từng mốc, bàn giao ngay trên đơn */}
      {tab === "all" && (
        <div className={cn(panel, "p-5")}>
          <p className="mb-4 text-[12.5px] text-muted-foreground">
            Đang giữ chỗ (10 phút) → Đã thanh toán qua payOS (tiền vào ví trung gian) → admin xác nhận đã nhận tiền (chờ giải ngân) → người thuê nhận phòng hoặc sau 3 ngày (đã giải ngân) → chủ trọ tạo lệnh rút, admin chuyển
            khoản. Nhánh khác: yêu cầu hoàn 70% trong 48 giờ, hết hạn giữ chỗ, lỗi tạo thanh toán.
          </p>
          <DepositTable mode="all" role="admin" onGoTab={setTab} />
        </div>
      )}

      {tab === "wallet" && <WalletPanel deposits={deposits.data ?? []} withdrawals={withdrawals.data ?? []} refunds={refunds.data ?? []} />}

      {dialog && (
        <PayoutDialog
          state={dialog}
          refundOf={dialog.kind === "withdrawals" ? doneRefundByDeposit.get(dialog.item.depositId) : undefined}
          depositVnd={depositById.get(dialog.item.depositId)?.amountVnd}
          title={depositById.get(dialog.item.depositId)?.listingTitle}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

// ─── Ví trung gian: số dư, tiền vào / ra, lịch sử giao dịch ─────────────────
const WalletPanel = ({ deposits, withdrawals, refunds }: { deposits: RentalDeposit[]; withdrawals: Withdrawal[]; refunds: RefundRequest[] }) => {
  const wallet = useAdminWallet();
  const w = wallet.data;
  const ledger = useMemo(() => buildLedger(deposits, withdrawals, refunds), [deposits, withdrawals, refunds]);
  const lp = useTablePaging(ledger.rows, "ledger");
  const cards = [
    { label: "Số dư ví trung gian", value: w?.balanceVnd, icon: Wallet },
    { label: "Tổng tiền vào", value: ledger.totalIn, icon: ArrowDownLeft },
    { label: "Tổng tiền ra", value: ledger.totalOut, icon: ArrowUpRight },
    { label: "Chờ chuyển (rút + hoàn)", value: w ? w.pendingWithdrawalVnd + w.pendingRefundVnd : undefined, icon: Hourglass },
  ];
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={cn(panel, "p-5")}>
            <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <c.icon className="h-3.5 w-3.5" /> {c.label}
            </p>
            <p className="mt-1.5 text-[24px] font-medium tabular-nums">
              {wallet.isLoading && c.value == null ? "…" : c.value != null ? vnd(c.value) : "—"}
            </p>
          </div>
        ))}
      </div>

      <div className={cn(panel, "p-5")}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="mb-1 text-[15px] font-semibold">Lịch sử giao dịch ví</h2>
            <p className="text-[12px] text-muted-foreground">Tiền cọc vào qua payOS, tiền ra khi admin chuyển cho chủ trọ hoặc hoàn cho người thuê</p>
          </div>
          <CustomSelect className="w-44" value={String(lp.pageSize)} onChange={(v) => lp.setPageSize(Number(v))} options={PAGE_SIZE_OPTIONS} />
        </div>
        {ledger.rows.length === 0 ? (
          <Empty>Chưa có giao dịch nào.</Empty>
        ) : (
          <>
            <ul className="divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
              {lp.pageItems.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-3">
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                      r.sign > 0 ? MONEY_CLS.inIcon : MONEY_CLS.outIcon,
                    )}
                  >
                    {r.sign > 0 ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold">{r.label}</p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {r.title} · {r.ref} · {dt(r.at)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={cn("text-[14px] font-semibold tabular-nums", r.sign > 0 ? MONEY_CLS.in : MONEY_CLS.out)}>
                      {r.sign > 0 ? "+" : "−"}
                      {vnd(r.amount)}
                    </p>
                    <p className="text-[11px] tabular-nums text-muted-foreground">Số dư {vnd(r.balance)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination p={lp} total={ledger.rows.length} unit="giao dịch" />
          </>
        )}
      </div>

    </div>
  );
};
