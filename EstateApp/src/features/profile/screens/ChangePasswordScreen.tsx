import React from 'react';
import { KeyRound } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';

// Dùng chung 2 role — bảng phân công chưa giao màn này cho ai
const ChangePasswordScreen = () => {
  return (
    <PlaceholderScreen
      title="Đổi mật khẩu"
      icon={KeyRound}
      owner="Chưa phân công"
      description="Đổi mật khẩu"
    />
  );
};

export default ChangePasswordScreen;
