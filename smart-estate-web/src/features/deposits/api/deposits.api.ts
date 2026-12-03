import { api } from "@/lib/axios";
import type { Dto } from "@/types/api";
import type { RentalDeposit } from "@/features/rental/api/rental.api";

/**
 * Đặt cọc qua ví trung gian (service rental, thiết kế RE.DEPOSIT_SAGA / RE.DEPOSIT_LIFECYCLE của BE).
 * Kiểu sinh từ OpenAPI (src/types/api). Trạng thái: PENDING_PAYMENT đã giữ chỗ chờ tiền (10 phút), PAID tiền
 * đã vào ví trung gian, EXPIRED hết 10 phút chưa trả, CANCELLED hệ thống lỗi giữa chừng đã nhả chỗ…
 */
export type DepositStatus = RentalDeposit["status"];

/** Kết quả POST /deposits (201): `expiresAt` hạn giữ chỗ = hạn link payOS, `checkoutUrl` trang payOS, `qrCode` chuỗi VietQR */
export type CreatedDeposit = Dto<"rental", "DepositCreatedDto">;

/** GET /deposits/:id: phần trang chờ thanh toán đọc */
export type Deposit = Pick<RentalDeposit, "id" | "status" | "listingId" | "amountVnd" | "expiresAt" | "paidAt">;

export interface DepositApi {
  /** Số tiền không gửi từ client: BE lấy tiền cọc từ tin (BR-04) */
  create: (listingId: string, idempotencyKey: string) => Promise<CreatedDeposit>;
  get: (depositId: string) => Promise<Deposit>;
}

export const depositApi: DepositApi = {
  /** Số tiền không gửi từ client: BE lấy từ tin đăng (BR-04). Bắt buộc Idempotency-Key. */
  create: (listingId, idempotencyKey) =>
    api
      .post<CreatedDeposit>("/deposits", { listingId }, { headers: { "Idempotency-Key": idempotencyKey } })
      .then((r) => r.data),

  get: (depositId) => api.get<Deposit>(`/deposits/${depositId}`).then((r) => r.data),
};

