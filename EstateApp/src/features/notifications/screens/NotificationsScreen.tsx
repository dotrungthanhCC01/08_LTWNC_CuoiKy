import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Bell } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';
import { SharedNavProp } from '../../../navigation/types';

// Dùng chung 2 role — Thông – Module 3 (thông báo)
const NotificationsScreen = () => {
  const navigation = useNavigation<SharedNavProp>();

  return (
    <PlaceholderScreen
      title="Thông báo"
      icon={Bell}
      owner="Thông – Module 3"
      description="Xem thông báo hệ thống"
      links={[
        {
          label: 'Notification Detail',
          onPress: () =>
            navigation.navigate('NotificationDetail', { id: 'demo' }),
        },
      ]}
    />
  );
};

export default NotificationsScreen;
