import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { SlidersHorizontal } from 'lucide-react-native';
import PlaceholderScreen from '../../components/common/PlaceholderScreen';
import { ClientNavProp } from '../../navigation/types';

// Thành – Module 1
const FilterScreen = () => {
  const navigation = useNavigation<ClientNavProp>();

  return (
    <PlaceholderScreen
      title="Bộ lọc"
      icon={SlidersHorizontal}
      owner="Thành – Module 1"
      description="Lọc giá, diện tích, loại hình, phòng ngủ"
      links={[
        {
          label: 'Property List',
          onPress: () => navigation.navigate('PropertyList'),
        },
      ]}
    />
  );
};

export default FilterScreen;
