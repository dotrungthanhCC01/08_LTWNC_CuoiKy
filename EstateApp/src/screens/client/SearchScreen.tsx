import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Search } from 'lucide-react-native';
import PlaceholderScreen from '../../components/common/PlaceholderScreen';
import { ClientNavProp } from '../../navigation/types';

// Tab "Tìm kiếm" — Thành – Module 1
const SearchScreen = () => {
  const navigation = useNavigation<ClientNavProp>();

  return (
    <PlaceholderScreen
      inTab
      title="Tìm kiếm"
      icon={Search}
      owner="Thành – Module 1"
      description="Tìm kiếm theo tên, địa chỉ, khu vực"
      links={[
        { label: 'Filter', onPress: () => navigation.navigate('Filter') },
        {
          label: 'Property List',
          onPress: () => navigation.navigate('PropertyList'),
        },
      ]}
    />
  );
};

export default SearchScreen;
