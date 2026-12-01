"use client";

import { RefreshButton } from "@/components/common/RefreshButton";
import { useMemo, useState } from "react";
import { X, Upload, FileCheck2, Send, Loader2, Landmark, Wallet, Hourglass, ArrowUpRight, ArrowDownLeft, CheckCircle2, Circle, Copy, QrCode, ChevronLeft, ChevronRight } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { buildVietQr, transferNote } from "@/features/payments/lib/vietqr";
import { buildLedger } from "@/features/payments/lib/ledger";
import Link from "next/link";
import { Dialog } from "@/components/ui/dialog";
import { toast, toastError } from "@/lib/toast";
import { useAdminDeposits, useHandOverDeposit, type RentalDeposit } from "@/features/rental/api/rental.api";
import {
  useAdminAuditLogs,
  useAdminPayoutDetail,
  useAdminRefunds,
  useAdminWallet,
  useAdminWithdrawals,
  usePayoutAction,
  type RefundRequest,
  type Withdrawal,
} from "@/features/payments/api/payments.api";
import { DEPOSIT_STATUS, REFUND_STATUS, WITHDRAWAL_STATUS, dt, shortId, vnd } from "@/features/rental/lib/labels";
import { ListState, StatusPill } from "@/features/rental/components/RentalUi";
import { DepositTable } from "@/features/rental/components/PaymentTable";
import { Empty, LiveBadge, Notice, PageHeader, Tabs, btnDanger, btnGhost, btnPrimary, labelCls, panel } from "@/features/admin/components/AdminUi";
import { cn } from "@/lib/utils";

type TabKey = "handover" | "refund" | "withdraw" | "all" | "wallet";

// ─── Hộp thoại xử lý rút tiền / hoàn cọc ────────────────────────────────────
type PayoutDialogState =
  | { kind: "withdrawals"; op: "complete" | "fail"; item: Withdrawal }
  | { kind: "refund-requests"; op: "complete" | "reject" | "fail"; item: RefundRequest };

const PAYOUT_META = {
  "withdrawals:complete": { title: "Chuyển tiền cọc cho chủ trọ", confirm: "Xác nhận đã chuyển tiền", file: true },
  "withdrawals:fail": { title: "Chuyển tiền cho chủ trọ thất bại", confirm: "Đánh dấu thất bại", danger: true },
  "refund-requests:complete": { title: "Hoàn tiền cọc cho người thuê", confirm: "Xác nhận đã chuyển tiền", file: true },
  "refund-requests:reject": { title: "Từ chối yêu cầu hoàn", confirm: "Từ chối yêu cầu", danger: true },
  "refund-requests:fail": { title: "Chuyển khoản hoàn thất bại", confirm: "Đánh dấu thất bại", danger: true },
} as const;

const PayoutDialog = ({ state, title, onClose }: { state: PayoutDialogState; title?: string; onClose: () => void }) => {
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
      toast.success(meta.confirm, { description: `Lệnh #${shortId(state.item.id)}` });
      onClose();
    } catch (err) {
      toastError(err, "Không xử lý được");
    }
  };

  const bank = detail.data?.bankAccount;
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
          <p className="text-[11.5px] text-muted-foreground">
            Chuyển cho {state.kind === "withdrawals" ? "chủ trọ" : "người thuê"}
          </p>
          <p className="mt-1 text-[24px] font-medium tabular-nums">{vnd(state.item.amountVnd)}</p>
          {detail.isLoading ? (
            <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tải tài khoản nhận…
            </p>
          ) : bank ? (
            <BankTransfer bank={bank} amountVnd={state.item.amountVnd} note={note} showQr={state.op === "complete"} />
          ) : (
            <p className="mt-3 text-[12px] text-[#86402F] dark:text-[#E3AE9F]">
              Người nhận chưa khai tài khoản ngân hàng — liên hệ qua kênh hỗ trợ.
            </p>
          )}
        </div>

        {needsFile ? (
          <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed border-border px-4 py-6 text-center hover:border-foreground/40">
            <input
              type="file"
              accept="image/jpeg,image/png,application/pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file ? <FileCheck2 className="h-6 w-6 text-[#3E5638]" /> : <Upload className="h-6 w-6 text-muted-foreground" />}
            <span className="text-[13px] font-medium">{file ? file.name : "Tải ảnh bill chuyển khoản"}</span>
            <span className="text-[11.5px] text-muted-foreground">Ảnh JPEG/PNG hoặc PDF · chứng từ đã dùng cho lệnh khác sẽ bị từ chối</span>
          </label>
        ) : (
          <div>
            <label className={labelCls}>Lý do *</label>
            <textarea
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={state.op === "reject" ? "VD: Người thuê đã nhận phòng theo xác nhận của chủ trọ" : "VD: Sai số tài khoản người nhận"}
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
          disabled={action.isPending || (needsFile ? !file : reason.trim().length === 0)}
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

/** Thông tin chuyển khoản + mã VietQR (tạo ngay trên trình duyệt) để admin quét bằng app ngân hàng */
const BankTransfer = ({
  bank,
  amountVnd,
  note,
  showQr,
}: {
  bank: { bankName: string; accountNumber: string; accountHolder: string };
  amountVnd: number;
  note: string;
  showQr: boolean;
}) => {
  const qr = showQr ? buildVietQr({ bankName: bank.bankName, accountNumber: bank.accountNumber, amountVnd, note }) : null;
  const copy = (v: string, label: string) => {
    void navigator.clipboard?.writeText(v);
    toast.success(`Đã chép ${label}`);
  };
  const rows = [
    { label: "Ngân hàng", value: bank.bankName },
    { label: "Số tài khoản", value: bank.accountNumber, mono: true, copy: true },
    { label: "Chủ tài khoản", value: bank.accountHolder },
    { label: "Nội dung", value: note, mono: true, copy: true },
  ];
  return (
    <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start">
      {showQr && (
        <div className="flex shrink-0 flex-col items-center gap-1.5">
          {qr ? (
            <div className="rounded-xl bg-white p-2.5">
              <QRCodeSVG value={qr} size={148} level="M" marginSize={0} />
            </div>
          ) : (
            <div className="flex h-[168px] w-[168px] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border px-3 text-center text-[11.5px] text-muted-foreground">
              <QrCode className="h-5 w-5" />
              Chưa có mã QR cho {bank.bankName} — chuyển khoản thủ công
            </div>
          )}
          {qr && <span className="text-[11px] text-muted-foreground">Quét bằng app ngân hàng</span>}
        </div>
      )}
      <dl className="min-w-0 flex-1 space-y-2 text-[12.5px]">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">{r.label}</dt>
            <dd className={cn("flex min-w-0 items-center gap-1.5 font-semibold", r.mono && "font-mono")}>
              <span className="truncate">{r.value}</span>
              {r.copy && (
                <button type="button" onClick={() => copy(r.value, r.label.toLowerCase())} className="text-muted-foreground hover:text-foreground cursor-pointer" aria-label={`Chép ${r.label}`}>
                  <Copy className="h-3.5 w-3.5" />
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

/** Điều kiện rút tiền của đơn (BE: đã giải ngân + admin đã xác nhận nhận tiền) */
const WithdrawChecks = ({ d }: { d?: RentalDeposit }) => {
  if (!d) return null;
  const checks = [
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

// ─── Dòng đơn cọc ───────────────────────────────────────────────────────────
const DepositRow = ({ d, onHandOver, busy }: { d: RentalDeposit; onHandOver?: () => void; busy?: boolean }) => (
  <li className={cn(panel, "flex flex-wrap items-center gap-x-6 gap-y-3 p-4")}>
    <div className="min-w-[240px] flex-1">
      <Link href={`/properties/${d.listingId}`} className="inline-flex items-center gap-1 text-[14px] font-medium hover:underline">
        {d.listingTitle} <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
      </Link>
      <p className="mt-0.5 text-[12px] text-muted-foreground">
        Đơn #{shortId(d.id)} · Người thuê #{shortId(d.tenantId)} · Chủ trọ #{shortId(d.ownerId)}
      </p>
      <p className="mt-0.5 text-[12px] text-muted-foreground">
        Tạo {dt(d.createdAt)}
        {d.paidAt && <> · Thanh toán {dt(d.paidAt)}</>}
        {d.adminConfirmedAt && <> · Admin xác nhận tiền {dt(d.adminConfirmedAt)}</>}
        {d.sellerAcknowledgedAt && <> · Chủ trọ xác nhận {dt(d.sellerAcknowledgedAt)}</>}
        {d.releasedAt && <> · Giải ngân {dt(d.releasedAt)}</>}
      </p>
    </div>
    <p className="text-[17px] font-medium tabular-nums">{vnd(d.amountVnd)}</p>
    <StatusPill {...DEPOSIT_STATUS[d.status]} />
    {onHandOver && (
      <button type="button" disabled={busy} onClick={onHandOver} className={btnPrimary}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Xác nhận đã nhận tiền
      </button>
    )}
  </li>
);

// ─── Trang ──────────────────────────────────────────────────────────────────
export const AdminDepositsPage = () => {
  const deposits = useAdminDeposits();
  const refunds = useAdminRefunds();
  const withdrawals = useAdminWithdrawals();
  const handOver = useHandOverDeposit();
  const [tab, setTab] = useState<TabKey>("all");
  const [dialog, setDialog] = useState<PayoutDialogState | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const depositById = useMemo(() => new Map((deposits.data ?? []).map((d) => [d.id, d])), [deposits.data]);
  const toHandOver = (deposits.data ?? []).filter((d) => d.allowedActions.includes("HAND_OVER"));
  const refundList = [...(refunds.data ?? [])].sort((a, b) => Number(b.status === "PENDING_ADMIN") - Number(a.status === "PENDING_ADMIN"));
  const withdrawList = [...(withdrawals.data ?? [])].sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING"));
  const openRefunds = refundList.filter((r) => r.status === "PENDING_ADMIN").length;
  const openWithdrawals = withdrawList.filter((w) => w.status === "PENDING").length;

  const doHandOver = async (d: RentalDeposit) => {
    setBusyId(d.id);
    try {
      await handOver.mutateAsync(d.id);
      toast.success("Đã xác nhận nhận tiền, chủ trọ sẽ thấy đơn", { description: d.listingTitle });
    } catch (err) {
      toastError(err, "Không xác nhận được");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý đặt cọc"
        desc="Xác nhận tiền cọc đã về, chuyển tiền cho chủ trọ / hoàn cho người thuê và theo dõi ví trung gian"
        actions={
          <>
            <LiveBadge />
            <RefreshButton />
          </>
        }
      />

      <Tabs<TabKey>
        value={tab}
        onChange={setTab}
        items={[
          { key: "all", label: "Tất cả đơn cọc", count: deposits.data?.length },
          { key: "handover", label: "Chờ xác nhận tiền", count: toHandOver.length, alert: true },
          { key: "refund", label: "Hoàn cọc", count: openRefunds, alert: true },
          { key: "withdraw", label: "Rút tiền", count: openWithdrawals, alert: true },
          { key: "wallet", label: "Ví & giao dịch" },
        ]}
      />

      {tab === "handover" && (
        <>
          <Notice>Người thuê đã thanh toán qua payOS. Kiểm tra tiền đã về tài khoản rồi bấm Xác nhận đã nhận tiền — đơn chuyển sang Chờ giải ngân bên chủ trọ.</Notice>
          <ListState loading={deposits.isLoading} error={deposits.error} onRetry={() => deposits.refetch()} empty={toHandOver.length === 0} emptyText="Không có đơn nào chờ xác nhận tiền.">
            <ul className="space-y-3">
              {toHandOver.map((d) => (
                <DepositRow key={d.id} d={d} busy={busyId === d.id} onHandOver={() => doHandOver(d)} />
              ))}
            </ul>
          </ListState>
        </>
      )}

      {tab === "refund" && (
        <ListState loading={refunds.isLoading} error={refunds.error} onRetry={() => refunds.refetch()} empty={refundList.length === 0} emptyText="Chưa có yêu cầu hoàn cọc.">
          <ul className="space-y-3">
            {refundList.map((r) => {
              const dep = depositById.get(r.depositId);
              return (
                <li key={r.id} className={cn(panel, "flex flex-wrap items-center gap-x-6 gap-y-3 p-4")}>
                  <div className="min-w-[240px] flex-1">
                    <p className="text-[14px] font-medium">{dep?.listingTitle ?? `Đơn #${shortId(r.depositId)}`}</p>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                      Lệnh #{shortId(r.id)} · {r.requesterType === "TENANT" ? "Người thuê yêu cầu (70%)" : "Hệ thống — tiền đến muộn (100%)"} · {dt(r.createdAt)}
                    </p>
                    {r.reason && <p className="mt-0.5 text-[12px] text-[#86402F] dark:text-[#E3AE9F]">Lý do: {r.reason}</p>}
                    {r.processedAt && <p className="mt-0.5 text-[12px] text-muted-foreground">Xử lý {dt(r.processedAt)}</p>}
                  </div>
                  <p className="text-[17px] font-medium tabular-nums">{vnd(r.amountVnd)}</p>
                  <StatusPill {...REFUND_STATUS[r.status]} />
                  {r.status === "PENDING_ADMIN" && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={btnPrimary} onClick={() => setDialog({ kind: "refund-requests", op: "complete", item: r })}>
                        <QrCode className="h-4 w-4" /> Chuyển tiền hoàn
                      </button>
                      {r.requesterType === "TENANT" && (
                        <button type="button" className={btnDanger} onClick={() => setDialog({ kind: "refund-requests", op: "reject", item: r })}>
                          <X className="h-4 w-4" /> Từ chối
                        </button>
                      )}
                      <button type="button" className={btnGhost} onClick={() => setDialog({ kind: "refund-requests", op: "fail", item: r })}>
                        Chuyển lỗi
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </ListState>
      )}

      {tab === "withdraw" && (
        <ListState loading={withdrawals.isLoading} error={withdrawals.error} onRetry={() => withdrawals.refetch()} empty={withdrawList.length === 0} emptyText="Chưa có lệnh rút tiền.">
          <ul className="space-y-3">
            {withdrawList.map((w) => {
              const dep = depositById.get(w.depositId);
              return (
                <li key={w.id} className={cn(panel, "flex flex-wrap items-center gap-x-6 gap-y-3 p-4")}>
                  <div className="min-w-[240px] flex-1">
                    <p className="text-[14px] font-medium">{dep?.listingTitle ?? `Đơn #${shortId(w.depositId)}`}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[12px] text-muted-foreground">
                      <Landmark className="h-3.5 w-3.5" /> {w.bankSnapshot.bankName} ••{w.bankSnapshot.accountLast4} · {w.bankSnapshot.accountHolder}
                    </p>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                      Lệnh #{shortId(w.id)} · Chủ trọ #{shortId(w.ownerId)} · {dt(w.createdAt)}
                      {w.processedAt && <> · Xử lý {dt(w.processedAt)}</>}
                    </p>
                    {w.reason && <p className="mt-0.5 text-[12px] text-[#86402F] dark:text-[#E3AE9F]">Lý do: {w.reason}</p>}
                    <WithdrawChecks d={dep} />
                    {w.status === "COMPLETED" && (
                      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
                        {w.receiptUrl && (
                          <a href={w.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium underline underline-offset-2">
                            <FileCheck2 className="h-3.5 w-3.5" /> Xem bill đã gửi
                          </a>
                        )}
                        {w.ownerConfirmedAt ? (
                          <span className="text-[#3E5638] dark:text-[#B7CCAD]">Chủ trọ đã xác nhận nhận tiền · {dt(w.ownerConfirmedAt)}</span>
                        ) : (
                          <span className="text-[#765A22] dark:text-[#DCC28E]">Chờ chủ trọ xác nhận đã nhận tiền</span>
                        )}
                      </p>
                    )}
                  </div>
                  <p className="text-[17px] font-medium tabular-nums">{vnd(w.amountVnd)}</p>
                  <StatusPill {...WITHDRAWAL_STATUS[w.status]} />
                  {w.status === "PENDING" && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={btnPrimary} onClick={() => setDialog({ kind: "withdrawals", op: "complete", item: w })}>
                        <QrCode className="h-4 w-4" /> Chuyển tiền
                      </button>
                      <button type="button" className={btnGhost} onClick={() => setDialog({ kind: "withdrawals", op: "fail", item: w })}>
                        Chuyển lỗi
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </ListState>
      )}

      {/* Toàn bộ đơn theo luồng thanh toán: lọc trạng thái, mở rộng xem từng mốc, bàn giao ngay trên đơn */}
      {tab === "all" && (
        <div className={cn(panel, "p-5")}>
          <p className="mb-4 text-[12.5px] text-muted-foreground">
            Đang giữ chỗ (10 phút) → Đã thanh toán qua payOS (tiền vào ví trung gian) → admin xác nhận đã nhận tiền (chờ giải ngân) → người thuê nhận phòng hoặc sau 3 ngày (đã giải ngân) → chủ trọ tạo lệnh rút, admin chuyển
            khoản. Nhánh khác: yêu cầu hoàn 70% trong 48 giờ, hết hạn giữ chỗ, lỗi tạo thanh toán.
          </p>
          <DepositTable mode="all" role="admin" />
        </div>
      )}

      {tab === "wallet" && <WalletPanel deposits={deposits.data ?? []} withdrawals={withdrawals.data ?? []} refunds={refunds.data ?? []} />}

      {dialog && (
        <PayoutDialog
          state={dialog}
          title={depositById.get(dialog.item.depositId)?.listingTitle}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

// ─── Ví trung gian + nhật ký thao tác tiền ──────────────────────────────────
const AUDIT_ACTION: Record<string, string> = {
  WITHDRAWAL_COMPLETED: "Hoàn tất rút tiền",
  WITHDRAWAL_FAILED: "Rút tiền thất bại",
  REFUND_COMPLETED: "Hoàn tất hoàn cọc",
  REFUND_REJECTED: "Từ chối hoàn cọc",
  REFUND_FAILED: "Hoàn cọc thất bại",
};

const LEDGER_PAGE = 8;

const WalletPanel = ({ deposits, withdrawals, refunds }: { deposits: RentalDeposit[]; withdrawals: Withdrawal[]; refunds: RefundRequest[] }) => {
  const wallet = useAdminWallet();
  const logs = useAdminAuditLogs();
  const [page, setPage] = useState(1);
  const w = wallet.data;
  const ledger = useMemo(() => buildLedger(deposits, withdrawals, refunds), [deposits, withdrawals, refunds]);
  const pages = Math.max(1, Math.ceil(ledger.rows.length / LEDGER_PAGE));
  const cur = Math.min(page, pages);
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
        <h2 className="mb-1 text-[15px] font-semibold">Lịch sử giao dịch ví</h2>
        <p className="mb-3 text-[12px] text-muted-foreground">Tiền cọc vào qua payOS, tiền ra khi admin chuyển cho chủ trọ hoặc hoàn cho người thuê</p>
        {ledger.rows.length === 0 ? (
          <Empty>Chưa có giao dịch nào.</Empty>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {ledger.rows.slice((cur - 1) * LEDGER_PAGE, cur * LEDGER_PAGE).map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-3">
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                      r.sign > 0 ? "bg-[#DFE8DA] text-[#3E5638] dark:bg-[#1F2A1C] dark:text-[#B7CCAD]" : "bg-secondary text-foreground",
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
                    <p className={cn("text-[14px] font-semibold tabular-nums", r.sign > 0 ? "text-[#3E5638] dark:text-[#B7CCAD]" : "text-foreground")}>
                      {r.sign > 0 ? "+" : "−"}
                      {vnd(r.amount)}
                    </p>
                    <p className="text-[11px] tabular-nums text-muted-foreground">Số dư {vnd(r.balance)}</p>
                  </div>
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <div className="mt-3 flex items-center justify-end gap-1 text-[12px]">
                <button type="button" disabled={cur <= 1} onClick={() => setPage(cur - 1)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-40 cursor-pointer" aria-label="Trang trước">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-12 text-center font-semibold tabular-nums">
                  {cur} / {pages}
                </span>
                <button type="button" disabled={cur >= pages} onClick={() => setPage(cur + 1)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-40 cursor-pointer" aria-label="Trang sau">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <div className={cn(panel, "p-5")}>
        <h2 className="mb-3 text-[15px] font-semibold">Nhật ký thao tác tiền (50 mục gần nhất)</h2>
        {logs.isLoading ? (
          <p className="py-8 text-center text-[13px] text-muted-foreground">Đang tải…</p>
        ) : (logs.data ?? []).length === 0 ? (
          <Empty>Chưa có thao tác nào.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {(logs.data ?? []).map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-[12.5px]">
                <span className="w-36 shrink-0 tabular-nums text-muted-foreground">{dt(l.createdAt)}</span>
                <span className="font-medium">{AUDIT_ACTION[l.action] ?? l.action}</span>
                <span className="text-muted-foreground">
                  {l.targetType === "WITHDRAWAL" ? "Lệnh rút" : "Lệnh hoàn"} #{shortId(l.targetId)} · Admin #{shortId(l.actorId)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
