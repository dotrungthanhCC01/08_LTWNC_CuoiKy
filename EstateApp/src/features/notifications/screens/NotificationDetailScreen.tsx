import React from 'react';
import { BellRing } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';

// Dùng chung 2 role — Hoàng – Module 2 — route params: { id }
const NotificationDetailScreen = () => {
  return (
    <PlaceholderScreen
      title="Chi tiết thông báo"
      icon={BellRing}
      owner="Hoàng – Module 2"
      description="Xem nội dung thông báo"
    />
  );
};

export default NotificationDetailScreen;
