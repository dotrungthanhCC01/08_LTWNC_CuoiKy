import type { Socket } from 'socket.io-client';
import { useNotificationStore } from '../store/useNotificationStore';
import { AppNotification } from '../types/notifications.types';

export const attachNotificationRealtime = (socket: Socket) => {
  const onNotification = (n: AppNotification) =>
    useNotificationStore.getState().receive(n);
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
