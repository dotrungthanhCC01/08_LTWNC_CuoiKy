import React from 'react';
import { SquarePlus } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';

// Mở từ nút "+" giữa thanh tab — Thông – Module 3
const CreatePropertyScreen = () => {
  return (
    <PlaceholderScreen
      title="Đăng tin mới"
      icon={SquarePlus}
      owner="Thông – Module 3"
      description="Đăng bất động sản mới"
    />
  );
};

export default CreatePropertyScreen;
