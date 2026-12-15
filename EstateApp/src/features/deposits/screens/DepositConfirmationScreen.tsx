import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { FileCheck2 } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';
import { ClientNavProp } from '../../../navigation/types';

// Hoàng – Module 2 — route params: { propertyId }
const DepositConfirmationScreen = () => {
  const navigation = useNavigation<ClientNavProp>();

  return (
    <PlaceholderScreen
      title="Xác nhận đặt cọc"
      icon={FileCheck2}
      owner="Hoàng – Module 2"
      description="Xác nhận thông tin đặt cọc"
      links={[
        {
          label: 'Payment QR',
          onPress: () => navigation.navigate('PaymentQR', { depositId: 'demo' }),
        },
      ]}
    />
  );
};

export default DepositConfirmationScreen;
