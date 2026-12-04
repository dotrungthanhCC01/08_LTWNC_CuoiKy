"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import type { Dto } from "@/types/api";
import { LIVE, fetchAllPages, newIdempotencyKey, type RentalDeposit } from "@/features/rental/api/rental.api";

/**
 * Service payment của BE: giao dịch ví, rút tiền (chủ trọ), duyệt rút tiền / hoàn cọc (admin), ví trung gian.
 * Rút tiền: chỉ gửi depositId, số tiền + tài khoản nhận do BE lấy (tài khoản ở /users/me/bank-account).
 * Hoàn tất rút tiền / hoàn cọc: multipart với file `receipt` (ảnh JPEG/PNG hoặc PDF chứng từ chuyển khoản).
 */

// ─── Kiểu dữ liệu sinh từ OpenAPI của service payment (src/types/api), không viết tay ─
export type WalletTransaction = Dto<"payment", "WalletTransactionDto">;
export type WalletTxType = WalletTransaction["type"];
export type BankSnapshot = Dto<"payment", "BankSnapshotDto">;
/** Số tài khoản đầy đủ: chỉ admin thấy ở chi tiết lệnh rút / hoàn để chuyển khoản */
export type BankAccountFull = Dto<"payment", "BankAccountDto">;

/**
 * Lệnh rút của chủ trọ. `ownerConfirmedAt`: chủ trọ bấm "Đã nhận được tiền" sau khi admin chuyển khoản kèm bill;
 * `receiptUrl`: link xem ảnh bill (presigned, hết hạn sau ~15 phút — danh sách tự tải lại).
 */
export type Withdrawal = Dto<"payment", "WithdrawalDto">;
export type WithdrawalStatus = Withdrawal["status"];

/** Yêu cầu hoàn cọc. `tenantConfirmedAt`: người thuê bấm "Đã nhận được tiền"; `receiptUrl` như lệnh rút. */
export type RefundRequest = Dto<"payment", "RefundDto">;
export type RefundStatus = RefundRequest["status"];

export type WalletSummary = Dto<"payment", "WalletSummaryDto">;

/** `before` / `after`: ảnh chụp bản ghi trước / sau thao tác. */
export type AuditLog = Dto<"payment", "AuditLogDto">;

const byNewest = <T extends { createdAt: string }>(list: T[]) =>
  [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const paymentKeys = {
  transactions: ["payments", "transactions", "mine"] as const,
  withdrawals: ["payments", "withdrawals", "mine"] as const,
  refunds: ["payments", "refunds", "mine"] as const,
  adminWithdrawals: ["payments", "admin", "withdrawals"] as const,
  adminRefunds: ["payments", "admin", "refunds"] as const,
  wallet: ["payments", "admin", "wallet"] as const,
  audit: ["payments", "admin", "audit"] as const,
};

// ─── Người dùng ──────────────────────────────────────────────────────────────
export const useMyTransactions = (enabled = true) =>
  useQuery({
    ...LIVE,
    queryKey: paymentKeys.transactions,
    queryFn: async () => byNewest(await fetchAllPages<WalletTransaction>("/payments/transactions/mine")),
    enabled,
  });

export const useMyWithdrawals = (enabled = true) =>
  useQuery({
    ...LIVE,
    queryKey: paymentKeys.withdrawals,
    queryFn: async () => byNewest(await fetchAllPages<Withdrawal>("/withdrawals/mine")),
    enabled,
  });

/** Yêu cầu hoàn tiền của người thuê (trạng thái, lý do từ chối, bill) — GET /payments/refunds/mine */
export const useMyRefunds = (enabled = true) =>
  useQuery({
    ...LIVE,
    queryKey: paymentKeys.refunds,
    queryFn: async () => byNewest(await fetchAllPages<RefundRequest>("/payments/refunds/mine")),
    enabled,
  });

/** Người thuê xác nhận đã nhận tiền hoàn — POST /payments/refunds/:id/confirm-received */
export const useConfirmRefundReceived = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.post<RefundRequest>(`/payments/refunds/${id}/confirm-received`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payments"] }),
  });
};

/** Chủ trọ xác nhận đã nhận tiền của lệnh rút đã hoàn tất — POST /withdrawals/:id/confirm-received */
export const useConfirmWithdrawalReceived = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.post<Withdrawal>(`/withdrawals/${id}/confirm-received`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payments"] }),
  });
};

export const useCreateWithdrawal = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (depositId: string) =>
      (
        await api.post<Withdrawal>(
          "/withdrawals",
          { depositId },
          { headers: { "Idempotency-Key": newIdempotencyKey() } },
        )
      ).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["rental"] });
    },
  });
};

// ─── Admin ───────────────────────────────────────────────────────────────────
export const useAdminWithdrawals = (enabled = true) =>
  useQuery({
    ...LIVE,
    queryKey: paymentKeys.adminWithdrawals,
    queryFn: async () => byNewest(await fetchAllPages<Withdrawal>("/admin/withdrawals")),
    enabled,
  });

export const useAdminRefunds = (enabled = true) =>
  useQuery({
    ...LIVE,
    queryKey: paymentKeys.adminRefunds,
    queryFn: async () => byNewest(await fetchAllPages<RefundRequest>("/admin/refund-requests")),
    enabled,
  });

/**
 * Số việc admin cần làm ở "Quản lý đặt cọc" (số trên sidebar) — cùng cách đếm với các tab trong trang:
 * đơn chờ "Xác nhận đã nhận tiền" (nút HAND_OVER, tab Tất cả đơn cọc) + yêu cầu hoàn chờ xử lý / chuyển lỗi
 * + lệnh rút chờ chuyển. Tự tải lại mỗi phút.
 */
export const useAdminDepositTodoCount = (enabled = true) => {
  const poll = { ...LIVE, enabled, refetchInterval: 60_000 } as const;
  // BE chỉ cho HAND_OVER khi đơn PAID / RELEASED mà admin chưa xác nhận tiền → chỉ hỏi 2 trạng thái này.
  // Khóa bắt đầu bằng "rental": bàn giao xong (useDepositAction làm mới ["rental"]) thì số tự giảm
  const handOver = useQuery({
    ...poll,
    queryKey: ["rental", "admin", "hand-over-todo"],
    queryFn: async () => {
      const lists = await Promise.all(
        (["PAID", "RELEASED"] as const).map((status) => fetchAllPages<RentalDeposit>("/admin/deposits", { status })),
      );
      return lists.flat().filter((d) => d.allowedActions.includes("HAND_OVER")).length;
    },
  });
  const refunds = useQuery({
    ...poll,
    queryKey: paymentKeys.adminRefunds,
    queryFn: async () => byNewest(await fetchAllPages<RefundRequest>("/admin/refund-requests")),
  });
  const withdrawals = useQuery({
    ...poll,
    queryKey: paymentKeys.adminWithdrawals,
    queryFn: async () => byNewest(await fetchAllPages<Withdrawal>("/admin/withdrawals")),
  });
  return (
    (handOver.data ?? 0) +
    (refunds.data ?? []).filter((r) => r.status === "PENDING_ADMIN" || r.status === "FAILED").length +
    (withdrawals.data ?? []).filter((w) => w.status === "PENDING").length
  );
};

/** Chi tiết có số tài khoản đầy đủ (chỉ admin) — để chuyển khoản */
export const useAdminPayoutDetail = (kind: "withdrawals" | "refund-requests", id: string | null) =>
  useQuery({
    ...LIVE,
    queryKey: ["payments", "admin", kind, id],
    queryFn: async () =>
      (await api.get<(Withdrawal | RefundRequest) & { bankAccount: BankAccountFull | null }>(`/admin/${kind}/${id}`))
        .data,
    enabled: !!id,
  });

export const useAdminWallet = () =>
  useQuery({
    ...LIVE,
    queryKey: paymentKeys.wallet,
    queryFn: async () => (await api.get<WalletSummary>("/admin/wallet")).data,
  });

export const useAdminAuditLogs = () =>
  useQuery({
    ...LIVE,
    queryKey: paymentKeys.audit,
    queryFn: async () => (await api.get<AuditLog[]>("/admin/audit-logs", { params: { page: 1, pageSize: 50 } })).data,
  });

export type PayoutAction =
  | { kind: "withdrawals"; op: "complete"; id: string; receipt: File }
  | { kind: "withdrawals"; op: "fail"; id: string; reason: string }
  | { kind: "refund-requests"; op: "complete"; id: string; receipt: File }
  | { kind: "refund-requests"; op: "reject" | "fail"; id: string; reason: string };

export const usePayoutAction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: PayoutAction) => {
      const url = `/admin/${a.kind}/${a.id}/${a.op}`;
      if (a.op === "complete") {
        const form = new FormData();
        form.append("receipt", a.receipt);
        // Ghi đè Content-Type mặc định (json) để axios gửi multipart, trình duyệt tự thêm boundary
        return (
          await api.post(url, form, {
            headers: { "Content-Type": "multipart/form-data", "Idempotency-Key": newIdempotencyKey() },
          })
        ).data;
      }
      return (await api.post(url, { reason: a.reason })).data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["rental"] });
    },
  });
};
