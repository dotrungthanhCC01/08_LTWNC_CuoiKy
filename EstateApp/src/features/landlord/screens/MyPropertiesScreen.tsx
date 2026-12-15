import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Building2 } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';
import { LandlordNavProp } from '../../../navigation/types';

// Tab "Tin đăng" — Thành (Module 3)
const MyPropertiesScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();

  return (
    <PlaceholderScreen
      inTab
      title="Tin đăng của tôi"
      icon={Building2}
      owner="Thành – Module 3"
      description="Danh sách bất động sản đã đăng"
      links={[
        {
          label: 'Property Management Detail',
          onPress: () =>
            navigation.navigate('PropertyManagementDetail', { id: 'demo' }),
        },
      ]}
    />
  );
};

export default MyPropertiesScreen;
