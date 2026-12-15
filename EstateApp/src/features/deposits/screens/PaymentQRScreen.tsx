import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { QrCode } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';
import { ClientNavProp } from '../../../navigation/types';

// Hoàng – Module 2 — route params: { depositId }
const PaymentQRScreen = () => {
  const navigation = useNavigation<ClientNavProp>();

  return (
    <PlaceholderScreen
      title="Thanh toán"
      icon={QrCode}
      owner="Hoàng – Module 2"
      description="Thanh toán qua PayOS"
      links={[
        {
          label: 'Payment Result',
          onPress: () =>
            navigation.navigate('PaymentResult', { depositId: 'demo' }),
        },
      ]}
    />
  );
};

export default PaymentQRScreen;
