import React from 'react';
import { Receipt } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';

// Hoàng – Module 2 — route params: { id }
const TransactionDetailScreen = () => {
  return (
    <PlaceholderScreen
      title="Chi tiết giao dịch"
      icon={Receipt}
      owner="Hoàng – Module 2"
      description="Chi tiết giao dịch"
    />
  );
};

export default TransactionDetailScreen;
