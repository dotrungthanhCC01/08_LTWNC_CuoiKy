"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import type { Dto } from "@/types/api";

/**
 * Service rental của BE (qua gateway /api/v1): lịch xem nhà + vòng đời đơn đặt cọc.
 * Ghi chú hợp đồng:
 * - Lịch xem KHÔNG có giờ hẹn (hai bên tự thống nhất qua chat). Chủ trọ chỉ được TỪ CHỐI, không có "chấp nhận".
 * - Tạo đơn cọc + yêu cầu hoàn bắt buộc header Idempotency-Key.
 * - BE chỉ trả id người thuê / chủ trọ (identity chưa có API công khai lấy tên theo id).
 */

// Kiểu dữ liệu sinh từ OpenAPI của service rental (src/types/api), không viết tay

// ─── Lịch xem ────────────────────────────────────────────────────────────────
export type Viewing = Dto<"rental", "ViewingDto">;
export type ViewingStatus = Viewing["status"];
export type ViewingCancelReason = NonNullable<Viewing["cancelReason"]>;

// ─── Đơn đặt cọc ─────────────────────────────────────────────────────────────
/**
 * Đơn cọc. `allowedActions`: nút người gọi được bấm (BE tính theo vai trò + trạng thái).
 * `moveOutRequestedAt`: người thuê đã yêu cầu trả phòng, chờ chủ trọ xác nhận; `movedOutAt`: đã trả phòng.
 * `checkoutUrl` / `qrCode` / `expiresAt` chỉ có khi người gọi là người thuê chủ đơn và đơn còn PENDING_PAYMENT.
 */
export type RentalDeposit = Dto<"rental", "DepositDto">;
export type DepositStatus = RentalDeposit["status"];
export type DepositAction = RentalDeposit["allowedActions"][number];

export const ALL_DEPOSIT_STATUSES: DepositStatus[] = [
  "PENDING_PAYMENT",
  "PAID",
  "EXPIRED",
  "REFUND_REQUESTED",
  "REFUNDED",
  "RELEASED",
  "WITHDRAWN",
];

/**
 * Thao tác có nút ở trang đơn cọc (bảng PaymentTable). Dùng để đếm "việc cần xử lý":
 * ACKNOWLEDGE không còn nút trên web; trả phòng làm ở Quản lý BĐS (người thuê) / Sản phẩm (chủ trọ).
 */
const DEPOSIT_PAGE_ACTIONS = new Set<DepositAction>(["CONFIRM_MOVE_IN", "REQUEST_REFUND", "HAND_OVER"]);
export const hasDepositPageAction = (d: { allowedActions: DepositAction[] }) => d.allowedActions.some((a) => DEPOSIT_PAGE_ACTIONS.has(a));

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

/** Chủ trọ xác nhận lịch hẹn (REQUESTED → CONFIRMED) */
export const useAcceptViewing = () =>
  useViewingAction(
    (id) => `/viewings/${id}/respond`,
    ({ note }) => ({ decision: "ACCEPT", ...(note ? { note } : {}) }),
  );
/** Chủ trọ từ chối lịch xem (REQUESTED → DECLINED, bắt buộc lý do) */
export const useDeclineViewing = () =>
  useViewingAction(
    (id) => `/viewings/${id}/respond`,
    ({ note }) => ({ decision: "DECLINE", note: note ?? "" }),
  );
/** Chủ trọ xác nhận yêu cầu hủy của khách (CANCEL_REQUESTED → CANCELLED) */
export const useApproveCancelViewing = () =>
  useViewingAction(
    (id) => `/viewings/${id}/respond`,
    ({ note }) => ({ decision: "APPROVE_CANCEL", ...(note ? { note } : {}) }),
  );
/** Người thuê hủy lịch (REQUESTED → CANCELLED ngay; CONFIRMED → CANCEL_REQUESTED chờ chủ trọ xác nhận hủy) */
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

const useDepositAction = (path: (id: string) => string, idempotent = false, method: "post" | "delete" = "post") => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      method === "delete"
        ? (await api.delete<RentalDeposit>(path(id))).data
        : (
            await api.post<RentalDeposit>(path(id), undefined, {
              headers: idempotent ? { "Idempotency-Key": newIdempotencyKey() } : undefined,
            })
          ).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rental"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
      // Trạng thái tin đổi theo đơn (vd. xác nhận trả phòng → Khả dụng)
      qc.invalidateQueries({ queryKey: ["listings"] });
      qc.invalidateQueries({ queryKey: ["properties"] });
    },
  });
};

/** Người thuê: hủy đơn đang chờ thanh toán (bấm Hủy trên trang payOS) → BE hủy link, nhả phòng ngay */
export const useCancelPendingDeposit = () => useDepositAction((id) => `/deposits/${id}/cancel`);
/** Người thuê: đã nhận phòng → giải ngân cho chủ trọ */
export const useConfirmMoveIn = () => useDepositAction((id) => `/deposits/${id}/confirm-move-in`);
/** Người thuê: yêu cầu hoàn 70% trong 48 giờ */
export const useRequestRefund = () => useDepositAction((id) => `/deposits/${id}/refund-request`, true);
/** Chủ trọ: xác nhận đơn sau khi admin bàn giao */
export const useAcknowledgeDeposit = () => useDepositAction((id) => `/deposits/${id}/acknowledge`);
/** Admin: xác nhận đã nhận tiền cọc và báo chủ trọ (BE gọi là "bàn giao" — mốc adminConfirmedAt) */
export const useHandOverDeposit = () => useDepositAction((id) => `/admin/deposits/${id}/hand-over`);
/** Người thuê: yêu cầu trả phòng (BE chặn khi còn yêu cầu bảo trì chưa xong) */
export const useRequestMoveOut = () => useDepositAction((id) => `/deposits/${id}/move-out-request`);
/** Người thuê: hủy yêu cầu trả phòng khi chủ trọ chưa xác nhận */
export const useCancelMoveOut = () => useDepositAction((id) => `/deposits/${id}/move-out-request`, false, "delete");
/** Chủ trọ: xác nhận người thuê đã trả phòng → tin về Khả dụng */
export const useConfirmMoveOut = () => useDepositAction((id) => `/deposits/${id}/confirm-move-out`);
