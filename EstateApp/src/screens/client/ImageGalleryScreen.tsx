import React from 'react';
import { Images } from 'lucide-react-native';
import PlaceholderScreen from '../../components/common/PlaceholderScreen';

// Thành – Module 1 — route params: { id }
const ImageGalleryScreen = () => {
  return (
    <PlaceholderScreen
      title="Thư viện ảnh"
      icon={Images}
      owner="Thành – Module 1"
      description="Xem ảnh bất động sản"
    />
  );
};

export default ImageGalleryScreen;
