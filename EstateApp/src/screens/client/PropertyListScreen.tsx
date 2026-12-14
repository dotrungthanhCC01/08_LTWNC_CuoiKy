import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { LayoutList } from 'lucide-react-native';
import PlaceholderScreen from '../../components/common/PlaceholderScreen';
import { ClientNavProp } from '../../navigation/types';

// Thành – Module 1
const PropertyListScreen = () => {
  const navigation = useNavigation<ClientNavProp>();

  return (
    <PlaceholderScreen
      title="Danh sách bất động sản"
      icon={LayoutList}
      owner="Thành – Module 1"
      description="Hiển thị danh sách bất động sản"
      links={[
        {
          label: 'Property Detail',
          onPress: () =>
            navigation.navigate('PropertyDetail', {
              id: 'estate-101',
              title: 'Vinhomes Grand Park Villa',
            }),
        },
      ]}
    />
  );
};

export default PropertyListScreen;
