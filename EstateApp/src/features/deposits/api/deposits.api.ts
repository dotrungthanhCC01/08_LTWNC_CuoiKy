import { apiRequest, apiRequestAll, apiRequestPaginated } from '../../../shared/api/apiClient';
import { CreateDepositInput, CreatedDeposit, Deposit, Refund } from '../types/deposits.types';

export const depositsApi = {
  create: (input: CreateDepositInput, idempotencyKey: string) =>
    apiRequest<CreatedDeposit>('/deposits', {
      method: 'POST',
      body: input,
      headers: { 'Idempotency-Key': idempotencyKey },
    }),

  mine: (page = 1, pageSize = 50) => apiRequestPaginated<Deposit>('/deposits/mine', { query: { page, pageSize } }),

  detail: (id: string) => apiRequest<Deposit>(`/deposits/${id}`),

  cancel: (id: string) => apiRequest<Deposit>(`/deposits/${id}/cancel`, { method: 'POST' }),

  confirmMoveIn: (id: string) => apiRequest<Deposit>(`/deposits/${id}/confirm-move-in`, { method: 'POST' }),

  requestRefund: (id: string, idempotencyKey: string) =>
    apiRequest<Deposit>(`/deposits/${id}/refund-request`, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
    }),

  requestMoveOut: (id: string) => apiRequest<Deposit>(`/deposits/${id}/move-out-request`, { method: 'POST' }),

  cancelMoveOut: (id: string) => apiRequest<Deposit>(`/deposits/${id}/move-out-request`, { method: 'DELETE' }),

  myRefunds: () => apiRequestAll<Refund>('/payments/refunds/mine'),

  confirmRefundReceived: (id: string) =>
    apiRequest<Refund>(`/payments/refunds/${id}/confirm-received`, { method: 'POST' }),
};
