import { apiRequest } from '../../../shared/api/apiClient';
import { ListingSummary } from '../../listings/types/listing.types';

// API yêu thích — service listing (/api/v1/favorites), cần đăng nhập
export const favoritesApi = {
  // Mới lưu đứng trước
  list: () => apiRequest<ListingSummary[]>('/favorites'),
  add: (listingId: string) =>
    apiRequest<{ listingId: string; favorited: true }>(
      `/favorites/${listingId}`,
      { method: 'POST' },
    ),
  remove: (listingId: string) =>
    apiRequest<void>(`/favorites/${listingId}`, { method: 'DELETE' }),
  clear: () => apiRequest<void>('/favorites', { method: 'DELETE' }),
};
