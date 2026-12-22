import type { Socket } from 'socket.io-client';
import { useNotificationStore } from '../store/useNotificationStore';
import { AppNotification } from '../types/notifications.types';

// Nghe sự kiện 'notification' trên socket dùng chung → thêm vào đầu danh sách (không gọi lại API).
// Trả về hàm gỡ listener. Gọi ở navigation/useRealtime.ts khi đăng nhập.
export const attachNotificationRealtime = (socket: Socket) => {
  const onNotification = (n: AppNotification) =>
    useNotificationStore.getState().receive(n);
  // Nối lại sau khi rớt mạng: BE không gửi bù → tải lại để không sót
  let everConnected = false;
  const onConnect = () => {
    if (everConnected) useNotificationStore.getState().load();
    everConnected = true;
  };

  socket.on('notification', onNotification);
  socket.on('connect', onConnect);
  return () => {
    socket.off('notification', onNotification);
    socket.off('connect', onConnect);
  };
};
