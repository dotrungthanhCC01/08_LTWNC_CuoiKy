import React from 'react';
import { ListChecks } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';

// Thông – Module 3
const WithdrawalHistoryScreen = () => {
  return (
    <PlaceholderScreen
      title="Lịch sử rút tiền"
      icon={ListChecks}
      owner="Thông – Module 3"
      description="Theo dõi yêu cầu rút tiền"
    />
  );
};

export default WithdrawalHistoryScreen;
