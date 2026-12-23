import { apiRequest, apiRequestAll } from '../../../shared/api/apiClient';
import { Viewing, ViewingDecision } from '../types/viewings.types';

export const viewingsApi = {
  request: (listingId: string, note?: string) =>
    apiRequest<Viewing>('/viewings', {
      method: 'POST',
      body: { listingId, ...(note ? { note } : {}) },
    }),

  mine: async () =>
    (await apiRequestAll<Viewing>('/viewings/mine')).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    ),

  respond: (id: string, decision: ViewingDecision, note?: string) =>
    apiRequest<Viewing>(`/viewings/${id}/respond`, {
      method: 'POST',
      body: { decision, ...(note ? { note } : {}) },
    }),

  cancel: (id: string) =>
    apiRequest<Viewing>(`/viewings/${id}/cancel`, { method: 'POST' }),
};
