import React from 'react';
import { UserPen } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';

// Dùng chung 2 role — Hoàng – Module 2
const EditProfileScreen = () => {
  return (
    <PlaceholderScreen
      title="Chỉnh sửa hồ sơ"
      icon={UserPen}
      owner="Hoàng – Module 2"
      description="Cập nhật thông tin cá nhân"
    />
  );
};

export default EditProfileScreen;
