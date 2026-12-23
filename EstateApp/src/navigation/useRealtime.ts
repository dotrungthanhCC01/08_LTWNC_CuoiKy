import { useEffect } from 'react';
import { AppState } from 'react-native';
import { disconnectSocket, getSocket } from '../shared/realtime/socket';
import { attachChatRealtime } from '../features/chat/realtime/chatRealtime';
import { useChatStore } from '../features/chat/store/useChatStore';
import { attachNotificationRealtime } from '../features/notifications/realtime/notificationRealtime';
import { useNotificationStore } from '../features/notifications/store/useNotificationStore';

export const useRealtime = (userId: string | undefined) => {
  useEffect(() => {
    if (!userId) return;

    const socket = getSocket();
    const detachChat = attachChatRealtime(socket, userId);
    const detachNotifications = attachNotificationRealtime(socket);

    const reload = () => {
      useChatStore.getState().loadConversations();
      useNotificationStore.getState().load();
    };
    reload();
    socket.connect();

    const appState = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      reload();
      if (!socket.connected) socket.connect();
    });

    return () => {
      appState.remove();
      detachChat();
      detachNotifications();
      disconnectSocket();
      useChatStore.getState().reset();
      useNotificationStore.getState().reset();
    };
  }, [userId]);
};
