import React from 'react';
import { MapPinned } from 'lucide-react-native';
import PlaceholderScreen from '../../components/common/PlaceholderScreen';

// Tab "Bản đồ" — Thành – Module 1
const MapViewScreen = () => {
  return (
    <PlaceholderScreen
      inTab
      title="Bản đồ"
      icon={MapPinned}
      owner="Thành – Module 1"
      description="Hiển thị vị trí bất động sản trên bản đồ"
    />
  );
};

export default MapViewScreen;
