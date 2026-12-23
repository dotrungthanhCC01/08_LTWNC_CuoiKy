// Tạo khóa cho header Idempotency-Key (vd: POST /deposits, POST /deposits/:id/refund-request).
// BE chỉ nhận chữ, số và . _ - : (tối đa 128 ký tự). Hermes không có crypto.randomUUID nên ghép thời gian + số ngẫu nhiên.
export const newIdempotencyKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
