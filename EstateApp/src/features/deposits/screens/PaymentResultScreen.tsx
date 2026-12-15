import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { CircleCheck } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';
import { ClientNavProp } from '../../../navigation/types';

// Hoàng – Module 2 — route params: { depositId }
const PaymentResultScreen = () => {
  const navigation = useNavigation<ClientNavProp>();

  return (
    <PlaceholderScreen
      title="Kết quả thanh toán"
      icon={CircleCheck}
      owner="Hoàng – Module 2"
      description="Kết quả thanh toán"
      links={[
        {
          label: 'Transaction Detail',
          onPress: () =>
            navigation.navigate('TransactionDetail', { id: 'demo' }),
        },
      ]}
    />
  );
};

export default PaymentResultScreen;
