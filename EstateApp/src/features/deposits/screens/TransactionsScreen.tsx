import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { ReceiptText } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';
import { ClientNavProp } from '../../../navigation/types';

// Hoàng – Module 2
const TransactionsScreen = () => {
  const navigation = useNavigation<ClientNavProp>();

  return (
    <PlaceholderScreen
      title="Lịch sử giao dịch"
      icon={ReceiptText}
      owner="Hoàng – Module 2"
      description="Lịch sử giao dịch"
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

export default TransactionsScreen;
