import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { ClipboardList } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';
import { LandlordNavProp } from '../../../navigation/types';

// Tab "Đơn cọc" — Thông – Module 3
const OrdersScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();

  return (
    <PlaceholderScreen
      inTab
      title="Đơn đặt cọc"
      icon={ClipboardList}
      owner="Thông – Module 3"
      description="Danh sách đơn đặt cọc"
      links={[
        {
          label: 'Order Detail',
          onPress: () => navigation.navigate('OrderDetail', { id: 'demo' }),
        },
      ]}
    />
  );
};

export default OrdersScreen;
