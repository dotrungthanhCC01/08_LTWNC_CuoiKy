"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CreditCard, Clock, Banknote } from "lucide-react";
import { toast, toastError } from "@/lib/toast";
import {
  useAcknowledgeDeposit,
  useConfirmMoveIn,
  useMyDeposits,
  useRequestRefund,
  type RentalDeposit,
} from "@/features/rental/api/rental.api";
import { useCreateWithdrawal, useMyWithdrawals, type Withdrawal } from "@/features/payments/api/payments.api";
import { DEPOSIT_STATUS, WITHDRAWAL_STATUS, dt, shortId, vnd } from "@/features/rental/lib/labels";
import { ConfirmDialog, ListState, RowButton, StatusPill } from "@/features/rental/components/RentalUi";
import { rememberCheckout } from "@/features/deposits/lib/pendingCheckout";

type Role = "tenant" | "landlord";
type Pending = { kind: "move-in" | "refund" | "ack" | "withdraw"; deposit: RentalDeposit } | null;

const remaining = (iso: string | null | undefined) => {
  if (!iso) return null;
  const ms = Date.parse(iso) - Date.now();
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3_600_000);
  return h >= 24 ? `${Math.floor(h / 24)} ngày ${h % 24} giờ` : h >= 1 ? `${h} giờ` : `${Math.ceil(ms / 60_000)} phút`;
};

const CONFIRM_META: Record<NonNullable<Pending>["kind"], { title: string; desc: string; label: string; danger?: boolean }> = {
  "move-in": {
    title: "Xác nhận đã nhận phòng?",
    desc: "Tiền cọc sẽ được giải ngân cho chủ trọ ngay và không thể yêu cầu hoàn nữa.",
    label: "Đã nhận phòng",
  },
  refund: {
    title: "Yêu cầu hoàn cọc?",
    desc: "Bạn được hoàn 70% tiền cọc. Admin sẽ chuyển khoản về tài khoản nhận tiền của bạn (khai ở mục Tài khoản nhận tiền).",
    label: "Gửi yêu cầu hoàn",
    danger: true,
  },
  ack: {
    title: "Xác nhận đơn đặt cọc?",
    desc: "Admin đã nhận đủ tiền cọc của người thuê. Xác nhận để giữ phòng cho họ — đơn chuyển sang Chờ giải ngân.",
    label: "Xác nhận",
  },
  withdraw: {
    title: "Rút tiền cọc về tài khoản?",
    desc: "Số tiền và tài khoản nhận do hệ thống lấy theo đơn và Tài khoản nhận tiền của bạn. Admin sẽ chuyển khoản rồi cập nhật chứng từ.",
    label: "Tạo lệnh rút",
  },
};

/**
 * Đơn đặt cọc (GET /deposits/mine). Nút hiện theo `allowedActions` BE trả về.
 * - Người thuê: Thanh toán tiếp (link payOS) · Đã nhận phòng · Yêu cầu hoàn 70% (trong 48 giờ)
 * - Chủ trọ: Xác nhận đơn (sau khi admin xác nhận đã nhận tiền) · Rút tiền (đơn đã giải ngân)
 */
export const DepositsList = ({ role }: { role: Role }) => {
  const q = useMyDeposits();
  const withdrawals = useMyWithdrawals(role === "landlord");
  const moveIn = useConfirmMoveIn();
  const refund = useRequestRefund();
  const ack = useAcknowledgeDeposit();
  const withdraw = useCreateWithdrawal();
  const [pending, setPending] = useState<Pending>(null);

  // Lệnh rút mới nhất của từng đơn
  const withdrawalByDeposit = useMemo(() => {
    const m = new Map<string, Withdrawal>();
    for (const w of withdrawals.data ?? []) if (!m.has(w.depositId)) m.set(w.depositId, w);
    return m;
  }, [withdrawals.data]);

  const run = async () => {
    if (!pending) return;
    const { kind, deposit } = pending;
    try {
      if (kind === "move-in") await moveIn.mutateAsync(deposit.id);
      if (kind === "refund") await refund.mutateAsync(deposit.id);
      if (kind === "ack") await ack.mutateAsync(deposit.id);
      if (kind === "withdraw") await withdraw.mutateAsync(deposit.id);
      toast.success(
        kind === "move-in"
          ? "Đã xác nhận nhận phòng"
          : kind === "refund"
            ? "Đã gửi yêu cầu hoàn cọc"
            : kind === "ack"
              ? "Đã xác nhận đơn"
              : "Đã tạo lệnh rút tiền",
      );
    } catch (err) {
      toastError(err, "Không thực hiện được");
      throw err;
    }
  };

  const list = q.data ?? [];

  return (
    <div>
      <ListState
        loading={q.isLoading}
        error={q.error}
        onRetry={() => q.refetch()}
        empty={list.length === 0}
        emptyText={
          role === "tenant"
            ? "Bạn chưa đặt cọc căn nào."
            : "Chưa có người thuê nào đặt cọc tin của bạn."
        }
      >
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {list.map((d) => {
            const s = DEPOSIT_STATUS[d.status];
            const w = withdrawalByDeposit.get(d.id);
            const canWithdraw =
              role === "landlord" && d.status === "RELEASED" && (!w || w.status === "FAILED");
            const refundLeft = d.allowedActions.includes("REQUEST_REFUND") ? remaining(d.refundDeadlineAt) : null;
            const autoLeft = d.status === "PAID" ? remaining(d.autoReleaseAt) : null;
            const payLeft = d.status === "PENDING_PAYMENT" ? remaining(d.expiresAt) : null;

            return (
              <li key={d.id} className="py-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/properties/${d.listingId}`}
                        className="inline-flex max-w-full items-center gap-1 text-[14px] font-bold text-zinc-900 hover:underline dark:text-white"
                      >
                        <span className="truncate">{d.listingTitle}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      </Link>
                      <StatusPill {...s} />
                    </div>
                    <p className="mt-1 text-[12px] text-zinc-400">
                      Đơn #{shortId(d.id)} · Tạo lúc {dt(d.createdAt)}
                      {d.paidAt && <> · Thanh toán {dt(d.paidAt)}</>}
                      {role === "landlord" && <> · Người thuê #{shortId(d.tenantId)}</>}
                    </p>

                    {/* Mốc quan trọng */}
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-zinc-500 dark:text-zinc-400">
                      {payLeft && (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                          <Clock className="h-3.5 w-3.5" /> Giữ chỗ còn {payLeft}
                        </span>
                      )}
                      {refundLeft && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> Còn {refundLeft} để yêu cầu hoàn
                        </span>
                      )}
                      {autoLeft && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> Tự giải ngân sau {autoLeft}
                        </span>
                      )}
                      {d.adminConfirmedAt && <span>Admin xác nhận đã nhận tiền {dt(d.adminConfirmedAt)}</span>}
                      {d.sellerAcknowledgedAt && <span>Chủ trọ xác nhận {dt(d.sellerAcknowledgedAt)}</span>}
                      {d.releasedAt && (
                        <span>
                          Giải ngân {dt(d.releasedAt)}
                          {d.releaseTrigger === "AUTO" ? " (tự động)" : " (người thuê xác nhận)"}
                        </span>
                      )}
                      {d.refundedAt && <span>Đã hoàn {dt(d.refundedAt)}</span>}
                    </div>

                    {role === "landlord" && w && (
                      <p className="mt-2 inline-flex flex-wrap items-center gap-2 text-[12px] text-zinc-500 dark:text-zinc-400">
                        <Banknote className="h-3.5 w-3.5" /> Lệnh rút {vnd(w.amountVnd)} về {w.bankSnapshot.bankName} ••
                        {w.bankSnapshot.accountLast4}
                        <StatusPill {...WITHDRAWAL_STATUS[w.status]} />
                        {w.reason && <span className="text-rose-500">· {w.reason}</span>}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <p className="text-[17px] font-extrabold tabular-nums text-zinc-900 dark:text-white">
                      {vnd(d.amountVnd)}
                    </p>
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      {role === "tenant" && d.checkoutUrl && (
                        <a
                          href={d.checkoutUrl}
                          onClick={() => rememberCheckout(d.id)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 text-[12.5px] font-semibold text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
                        >
                          <CreditCard className="h-3.5 w-3.5" /> Thanh toán tiếp
                        </a>
                      )}
                      {d.allowedActions.includes("CONFIRM_MOVE_IN") && (
                        <RowButton variant="primary" onClick={() => setPending({ kind: "move-in", deposit: d })}>
                          Đã nhận phòng
                        </RowButton>
                      )}
                      {d.allowedActions.includes("REQUEST_REFUND") && (
                        <RowButton variant="danger" onClick={() => setPending({ kind: "refund", deposit: d })}>
                          Yêu cầu hoàn 70%
                        </RowButton>
                      )}
                      {d.allowedActions.includes("ACKNOWLEDGE") && (
                        <RowButton variant="primary" onClick={() => setPending({ kind: "ack", deposit: d })}>
                          Xác nhận đơn
                        </RowButton>
                      )}
                      {canWithdraw && (
                        <RowButton variant="primary" onClick={() => setPending({ kind: "withdraw", deposit: d })}>
                          <Banknote className="h-3.5 w-3.5" /> Rút tiền
                        </RowButton>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </ListState>

      {pending && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setPending(null)}
          title={CONFIRM_META[pending.kind].title}
          description={
            <>
              <span className="font-semibold text-zinc-800 dark:text-zinc-100">{pending.deposit.listingTitle}</span> ·{" "}
              {vnd(
                pending.kind === "refund" ? Math.round(pending.deposit.amountVnd * 0.7) : pending.deposit.amountVnd,
              )}
              <br />
              {CONFIRM_META[pending.kind].desc}
            </>
          }
          confirmLabel={CONFIRM_META[pending.kind].label}
          danger={CONFIRM_META[pending.kind].danger}
          onConfirm={run}
        />
      )}
    </div>
  );
};
