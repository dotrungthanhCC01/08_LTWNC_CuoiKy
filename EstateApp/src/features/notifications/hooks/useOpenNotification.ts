import { useCallback } from 'react';
import { ParamListBase, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';
import { AppNotification } from '../types/notifications.types';
import { targetOf } from '../utils/notificationMeta';

// Bấm 1 thông báo: đánh dấu đã đọc + mở đúng màn liên quan (đơn cọc, rút tiền, tin đăng...).
// Màn đích khác nhau theo role nên dùng kiểu navigation chung (ParamListBase).
export const useOpenNotification = () => {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const role = useAuthStore(s => s.user?.role);
  const markRead = useNotificationStore(s => s.markRead);

  // fromDetail = đang ở màn Chi tiết: không có màn đích thì thôi, không mở lại chính nó
  return useCallback(
    (n: AppNotification, fromDetail = false) => {
      markRead([n.id]);
      const target = targetOf(n, role);
      if (target) navigation.navigate(target.name, target.params);
      else if (!fromDetail) navigation.navigate('NotificationDetail', { id: n.id });
    },
    [navigation, role, markRead],
  );
};
