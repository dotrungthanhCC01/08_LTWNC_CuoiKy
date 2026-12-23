// API của feature "deposits" (service rental, /api/v1/deposits)
import { apiRequest, apiRequestPaginated } from '../../../shared/api/apiClient';
import { CreateDepositInput, CreatedDeposit, Deposit } from '../types/deposits.types';

export const depositsApi = {
  // Đặt cọc: giữ chỗ tin 10 phút + tạo link payOS. Số tiền không gửi lên: BE tự lấy từ tin đăng.
  // Idempotency-Key bắt buộc: bấm lại sau lỗi mạng với cùng khóa thì BE không tạo đơn trùng
  create: (input: CreateDepositInput, idempotencyKey: string) =>
    apiRequest<CreatedDeposit>('/deposits', {
      method: 'POST',
      body: input,
      headers: { 'Idempotency-Key': idempotencyKey },
    }),

  // Đơn đặt cọc của tôi, mới nhất trước. BE cho tối đa 50 đơn / trang
  mine: (page = 1, pageSize = 50) => apiRequestPaginated<Deposit>('/deposits/mine', { query: { page, pageSize } }),

  // Chi tiết đơn. Đơn đang chờ thanh toán của chính tôi thì có kèm qrCode / checkoutUrl / expiresAt
  detail: (id: string) => apiRequest<Deposit>(`/deposits/${id}`),

  // Hủy đơn đang chờ thanh toán: BE hủy link payOS rồi nhả phòng ngay (không chờ hết 10 phút)
  cancel: (id: string) => apiRequest<Deposit>(`/deposits/${id}/cancel`, { method: 'POST' }),

  // ── Các thao tác của người thuê với đơn đã trả tiền. Mỗi hàm trả lại đơn sau khi đổi trạng thái ──
  // Đã nhận phòng: PAID → RELEASED (giải ngân cho chủ trọ)
  confirmMoveIn: (id: string) => apiRequest<Deposit>(`/deposits/${id}/confirm-move-in`, { method: 'POST' }),

  // Yêu cầu hoàn 70% trong 48 giờ: PAID → REFUND_REQUESTED. Idempotency-Key bắt buộc như lúc tạo đơn
  requestRefund: (id: string, idempotencyKey: string) =>
    apiRequest<Deposit>(`/deposits/${id}/refund-request`, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
    }),

  // Yêu cầu trả phòng (đơn đã giải ngân, chưa trả) → chờ chủ trọ xác nhận
  requestMoveOut: (id: string) => apiRequest<Deposit>(`/deposits/${id}/move-out-request`, { method: 'POST' }),

  // Hủy yêu cầu trả phòng khi chủ trọ chưa xác nhận
  cancelMoveOut: (id: string) => apiRequest<Deposit>(`/deposits/${id}/move-out-request`, { method: 'DELETE' }),
};
