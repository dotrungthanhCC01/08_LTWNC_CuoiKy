"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import { LIVE, fetchAllPages, newIdempotencyKey } from "@/features/rental/api/rental.api";

/**
 * Service payment của BE: giao dịch ví, rút tiền (chủ trọ), duyệt rút tiền / hoàn cọc (admin), ví trung gian.
 * Rút tiền: chỉ gửi depositId, số tiền + tài khoản nhận do BE lấy (tài khoản ở /users/me/bank-account).
 * Hoàn tất rút tiền / hoàn cọc: multipart với file `receipt` (ảnh JPEG/PNG hoặc PDF chứng từ chuyển khoản).
 */

export type WalletTxType = "DEPOSIT_IN" | "LATE_PAYMENT_IN" | "WITHDRAW_OUT" | "REFUND_OUT";
export interface WalletTransaction {
  id: string;
  type: WalletTxType;
  amountVnd: number;
  depositId: string | null;
  createdAt: string;
}

export interface BankSnapshot {
  bankName: string;
  accountHolder: string;
  accountLast4: string;
}
export interface BankAccountFull {
  bankName: string;
  accountHolder: string;
  accountNumber: string;
}

export type WithdrawalStatus = "PENDING" | "COMPLETED" | "FAILED";
export interface Withdrawal {
  id: string;
  depositId: string;
  ownerId: string;
  amountVnd: number;
  bankSnapshot: BankSnapshot;
  status: WithdrawalStatus;
  reason: string | null;
  receiptId: string | null;
  processedBy: string | null;
  processedAt: string | null;
  /** Chủ trọ bấm "Đã nhận được tiền" sau khi admin chuyển khoản kèm bill */
  ownerConfirmedAt?: string | null;
  /** Link xem ảnh bill (presigned, hết hạn sau ~15 phút — danh sách tự tải lại) */
  receiptUrl?: string | null;
  createdAt: string;
}

export type RefundStatus = "PENDING_ADMIN" | "COMPLETED" | "REJECTED" | "FAILED";
export interface RefundRequest {
  id: string;
  depositId: string;
  tenantId: string;
  requesterType: "TENANT" | "SYSTEM";
  amountVnd: number;
  status: RefundStatus;
  reason: string | null;
  receiptId: string | null;
  processedBy: string | null;
  processedAt: string | null;
  /** Người thuê bấm "Đã nhận được tiền" sau khi admin chuyển khoản kèm bill */
  tenantConfirmedAt?: string | null;
  /** Link xem ảnh bill (presigned, hết hạn sau ~15 phút — danh sách tự tải lại) */
  receiptUrl?: string | null;
  createdAt: string;
}

export interface WalletSummary {
  balanceVnd: number;
  pendingWithdrawalVnd: number;
  pendingRefundVnd: number;
}

export interface AuditLog {
  id: string;
  actorId: string;
  action: string;
  targetType: "WITHDRAWAL" | "REFUND";
  targetId: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  correlationId: string | null;
  createdAt: string;
}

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
