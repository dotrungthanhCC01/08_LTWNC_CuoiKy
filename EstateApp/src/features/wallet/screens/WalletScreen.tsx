import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Wallet } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';
import { LandlordNavProp } from '../../../navigation/types';

// Tab "Ví" — Thông – Module 3
const WalletScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();

  return (
    <PlaceholderScreen
      inTab
      title="Ví của tôi"
      icon={Wallet}
      owner="Thông – Module 3"
      description="Xem số dư ví"
      links={[
        { label: 'Withdraw', onPress: () => navigation.navigate('Withdraw') },
        {
          label: 'Wallet History',
          onPress: () => navigation.navigate('WalletHistory'),
        },
        {
          label: 'Withdrawal History',
          onPress: () => navigation.navigate('WithdrawalHistory'),
        },
      ]}
    />
  );
};

export default WalletScreen;
