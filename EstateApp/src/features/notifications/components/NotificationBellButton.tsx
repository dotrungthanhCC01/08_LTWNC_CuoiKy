import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Bell } from 'lucide-react-native';
import BadgeIconButton from '../../../shared/components/BadgeIconButton';
import { SharedNavProp } from '../../../navigation/types';
import { useUnreadNotificationCount } from '../store/useNotificationStore';

// Chuông trên header (Home của khách, Dashboard của chủ trọ): số thông báo chưa đọc, bấm mở màn Thông báo
const NotificationBellButton = () => {
  const navigation = useNavigation<SharedNavProp>();
  const count = useUnreadNotificationCount();
  return (
    <BadgeIconButton
      icon={Bell}
      label="Thông báo"
      count={count}
      onPress={() => navigation.navigate('Notifications')}
    />
  );
};

export default NotificationBellButton;
