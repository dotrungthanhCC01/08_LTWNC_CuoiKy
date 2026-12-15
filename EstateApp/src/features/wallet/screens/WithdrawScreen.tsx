import React from 'react';
import { Banknote } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';

// Thông – Module 3
const WithdrawScreen = () => {
  return (
    <PlaceholderScreen
      title="Rút tiền"
      icon={Banknote}
      owner="Thông – Module 3"
      description="Gửi yêu cầu rút tiền"
    />
  );
};

export default WithdrawScreen;
