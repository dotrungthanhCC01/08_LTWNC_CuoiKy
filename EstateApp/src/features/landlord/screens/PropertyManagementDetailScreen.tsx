import React from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ChartNoAxesColumn } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';
import { LandlordNavProp, LandlordRoute } from '../../../navigation/types';

// Thông – Module 3 — route params: { id }
const PropertyManagementDetailScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const { id } = useRoute<LandlordRoute<'PropertyManagementDetail'>>().params;

  return (
    <PlaceholderScreen
      title="Quản lý tin đăng"
      icon={ChartNoAxesColumn}
      owner="Thông – Module 3"
      description="Chi tiết và trạng thái tin đăng"
      links={[
        {
          label: 'Edit Property',
          onPress: () => navigation.navigate('EditProperty', { id }),
        },
      ]}
    />
  );
};

export default PropertyManagementDetailScreen;
