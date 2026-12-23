import {
  apiRequest,
  apiRequestPaginated,
} from '../../../shared/api/apiClient';
import { AppNotification } from '../types/notifications.types';

export const notificationsApi = {
  list: (page = 1, pageSize = 30) =>
    apiRequestPaginated<AppNotification>('/notifications', {
      query: { page, pageSize },
    }),

  markRead: (id: string) =>
    apiRequest<AppNotification>(`/notifications/${id}/read`, {
      method: 'PATCH',
    }),
};
