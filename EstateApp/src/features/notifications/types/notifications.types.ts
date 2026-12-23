// Kiểu dữ liệu thông báo — chép theo NotificationDto của service notification
// (BE/.../services/notification/src/notification/dto/notification.dto.ts)

export type AppNotification = {
  id: string;
  // Mã loại: DEPOSIT_PAID, WITHDRAWAL_COMPLETED, VIEWING_REQUESTED... (xem utils/notificationMeta.ts)
  type: string;
  title: string;
  body: string;
  // id liên quan + deepLink theo BE, vd { depositId, listingId, deepLink: '/deposits/<id>' }
  data: Record<string, string>;
  readAt: string | null;
  createdAt: string;
};
