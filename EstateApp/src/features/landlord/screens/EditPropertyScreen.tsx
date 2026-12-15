import React from 'react';
import { PencilLine } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';

// Thông – Module 3 — route params: { id }
const EditPropertyScreen = () => {
  return (
    <PlaceholderScreen
      title="Chỉnh sửa tin"
      icon={PencilLine}
      owner="Thông – Module 3"
      description="Chỉnh sửa bất động sản"
    />
  );
};

export default EditPropertyScreen;
