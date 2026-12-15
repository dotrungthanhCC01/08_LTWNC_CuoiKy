import React from 'react';
import { UserRoundCheck } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';

// Thông – Module 3 — route params: { id }
const OrderDetailScreen = () => {
  return (
    <PlaceholderScreen
      title="Chi tiết đơn cọc"
      icon={UserRoundCheck}
      owner="Thông – Module 3"
      description="Chi tiết đơn và người đặt cọc"
    />
  );
};

export default OrderDetailScreen;
