"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";

/**
 * Service rental của BE (qua gateway /api/v1): lịch xem nhà + vòng đời đơn đặt cọc.
 * Ghi chú hợp đồng:
 * - Lịch xem KHÔNG có giờ hẹn (hai bên tự thống nhất qua chat). Chủ trọ chỉ được TỪ CHỐI, không có "chấp nhận".
 * - Tạo đơn cọc + yêu cầu hoàn bắt buộc header Idempotency-Key.
 * - BE chỉ trả id người thuê / chủ trọ (identity chưa có API công khai lấy tên theo id).
 */

// ─── Lịch xem ────────────────────────────────────────────────────────────────
export type ViewingStatus = "REQUESTED" | "DECLINED" | "CONFIRMED" | "CANCELLED";
export type ViewingCancelReason = "TENANT" | "LISTING_DEPOSITED";

export interface Viewing {
  id: string;
  listingId: string;
  listingTitle: string;
  tenantId: string;
  ownerId: string;
  status: ViewingStatus;
  cancelReason: ViewingCancelReason | null;
  note: string | null;
  createdAt: string;
}

// ─── Đơn đặt cọc ─────────────────────────────────────────────────────────────
export type DepositStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "EXPIRED"
  | "CANCELLED"
  | "REFUND_REQUESTED"
  | "REFUNDED"
  | "RELEASED"
  | "WITHDRAWN";

export const ALL_DEPOSIT_STATUSES: DepositStatus[] = [
  "PENDING_PAYMENT",
  "PAID",
  "EXPIRED",
  "CANCELLED",
  "REFUND_REQUESTED",
  "REFUNDED",
  "RELEASED",
  "WITHDRAWN",
];

export type DepositAction = "CONFIRM_MOVE_IN" | "REQUEST_REFUND" | "ACKNOWLEDGE" | "HAND_OVER";

export interface RentalDeposit {
  id: string;
  listingId: string;
  listingTitle: string;
  tenantId: string;
  ownerId: string;
  amountVnd: number;
  status: DepositStatus;
  paidAt: string | null;
  refundDeadlineAt: string | null;
  autoReleaseAt: string | null;
  adminConfirmedAt: string | null;
  sellerAcknowledgedAt: string | null;
  releasedAt: string | null;
  releaseTrigger: "TENANT" | "AUTO" | null;
  refundedAt: string | null;
  withdrawnAt: string | null;
  createdAt: string;
  /** Nút người gọi được bấm (BE tính theo vai trò + trạng thái) */
  allowedActions: DepositAction[];
  /** Chỉ có khi người gọi là người thuê chủ đơn và đơn còn PENDING_PAYMENT */
  checkoutUrl?: string;
  qrCode?: string;
  expiresAt?: string;
}

/** Lấy hết các trang (BE giới hạn pageSize ≤ 50) */
export async function fetchAllPages<T>(url: string, params: Record<string, unknown> = {}): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await api.get<T[]>(url, { params: { ...params, page, pageSize: 50 } });
    all.push(...res.data);
    if (page >= (res.meta.totalPages ?? 1)) break;
  }
  return all;
}

export const newIdempotencyKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const byNewest = <T extends { createdAt: string }>(list: T[]) =>
  [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/**
 * Dữ liệu tiền / lịch hẹn phải luôn mới: bỏ cache 5 phút mặc định (lib/react-query.ts),
 * tải lại khi mở trang và khi quay lại tab (vd. vừa thanh toán xong bên payOS).
 */
export const LIVE = { staleTime: 0, refetchOnMount: "always", refetchOnWindowFocus: true } as const;

export const rentalKeys = {
  viewings: ["rental", "viewings", "mine"] as const,
  deposits: ["rental", "deposits", "mine"] as const,
  adminDeposits: ["rental", "admin", "deposits"] as const,
};

// ─── Hooks: lịch xem ─────────────────────────────────────────────────────────
export const useMyViewings = (enabled = true) =>
  useQuery({
    ...LIVE,
    queryKey: rentalKeys.viewings,
    queryFn: async () => byNewest(await fetchAllPages<Viewing>("/viewings/mine")),
    enabled,
  });

const useViewingAction = (path: (id: string) => string, body?: (arg: { id: string; note?: string }) => unknown) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arg: { id: string; note?: string }) =>
      (await api.post<Viewing>(path(arg.id), body ? body(arg) : undefined)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: rentalKeys.viewings }),
  });
};

/** Chủ trọ từ chối lịch xem (BE chỉ cho DECLINE) */
export const useDeclineViewing = () =>
  useViewingAction(
    (id) => `/viewings/${id}/respond`,
    ({ note }) => ({ decision: "DECLINE", ...(note ? { note } : {}) }),
  );
/** Người thuê xác nhận đã đi xem */
export const useConfirmViewed = () => useViewingAction((id) => `/viewings/${id}/confirm-viewed`);
/** Người thuê hủy lịch */
export const useCancelViewing = () => useViewingAction((id) => `/viewings/${id}/cancel`);

// ─── Hooks: đơn cọc ──────────────────────────────────────────────────────────
export const useMyDeposits = (enabled = true) =>
  useQuery({
    ...LIVE,
    queryKey: rentalKeys.deposits,
    queryFn: async () => byNewest(await fetchAllPages<RentalDeposit>("/deposits/mine")),
    enabled,
    refetchInterval: (q) => (q.state.data?.some((d) => d.status === "PENDING_PAYMENT") ? 5000 : false),
  });

export const useAdminDeposits = (enabled = true) =>
  useQuery({
    ...LIVE,
    queryKey: rentalKeys.adminDeposits,
    // Không truyền status thì BE chỉ trả đơn PAID chưa xác nhận tiền → hỏi từng trạng thái rồi gộp
    queryFn: async () =>
      byNewest((await Promise.all(ALL_DEPOSIT_STATUSES.map((status) => fetchAllPages<RentalDeposit>("/admin/deposits", { status })))).flat()),
    enabled,
  });

const useDepositAction = (path: (id: string) => string, idempotent = false) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      (
        await api.post<RentalDeposit>(path(id), undefined, {
          headers: idempotent ? { "Idempotency-Key": newIdempotencyKey() } : undefined,
        })
      ).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rental"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
    },
  });
};

/** Người thuê: đã nhận phòng → giải ngân cho chủ trọ */
export const useConfirmMoveIn = () => useDepositAction((id) => `/deposits/${id}/confirm-move-in`);
/** Người thuê: yêu cầu hoàn 70% trong 48 giờ */
export const useRequestRefund = () => useDepositAction((id) => `/deposits/${id}/refund-request`, true);
/** Chủ trọ: xác nhận đơn sau khi admin bàn giao */
export const useAcknowledgeDeposit = () => useDepositAction((id) => `/deposits/${id}/acknowledge`);
/** Admin: xác nhận đã nhận tiền cọc và báo chủ trọ (BE gọi là "bàn giao" — mốc adminConfirmedAt) */
export const useHandOverDeposit = () => useDepositAction((id) => `/admin/deposits/${id}/hand-over`);
