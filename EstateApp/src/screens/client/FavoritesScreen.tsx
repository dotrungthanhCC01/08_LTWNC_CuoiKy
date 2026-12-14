import React from 'react';
import { Heart } from 'lucide-react-native';
import PlaceholderScreen from '../../components/common/PlaceholderScreen';

// Tab "Yêu thích" — Thành – Module 1
const FavoritesScreen = () => {
  return (
    <PlaceholderScreen
      inTab
      title="Yêu thích"
      icon={Heart}
      owner="Thành – Module 1"
      description="Thêm, xóa, xem danh sách yêu thích"
    />
  );
};

export default FavoritesScreen;
