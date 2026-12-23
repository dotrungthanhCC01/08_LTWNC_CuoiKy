import {
  apiRequest,
  apiRequestPaginated,
} from '../../../shared/api/apiClient';
import { AppNotification } from '../types/notifications.types';

// API thông báo — service notification (/api/v1/notifications), cần đăng nhập.
// Thông báo MỚI không cần gọi lại API: BE đẩy sự kiện 'notification' qua socket (realtime/notificationRealtime.ts)
export const notificationsApi = {
  // Của tôi, mới nhất trước
  list: (page = 1, pageSize = 30) =>
    apiRequestPaginated<AppNotification>('/notifications', {
      query: { page, pageSize },
    }),

  // Đánh dấu đã đọc (gọi lại vẫn 200). BE không có route "đọc tất cả" → gọi từng cái
  markRead: (id: string) =>
    apiRequest<AppNotification>(`/notifications/${id}/read`, {
      method: 'PATCH',
    }),
};
