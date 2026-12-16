import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { LayoutDashboard } from 'lucide-react-native';
import PlaceholderScreen from '../../../shared/components/PlaceholderScreen';
import { LandlordNavProp } from '../../../navigation/types';

// Tab "Tổng quan" — Thành (Module 3)
const LandlordDashboardScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();

  return (
    <PlaceholderScreen
      inTab
      title="Tổng quan"
      icon={LayoutDashboard}
      owner="Thành – Module 3"
      description="Tổng quan tin đăng, đơn hàng, doanh thu"
      links={[
        // Landlord không có tab Hồ sơ → vào Hồ sơ từ Dashboard
        { label: 'Profile', onPress: () => navigation.navigate('Profile') },
        {
          label: 'Notifications',
          onPress: () => navigation.navigate('Notifications'),
        },
        // Tạm thời: khi dựng header Dashboard thật thì đặt <ChatHeaderButton /> + <NotificationBellButton />
        // cạnh avatar (giống Home của khách) thay cho 2 dòng này
        { label: 'Tin nhắn', onPress: () => navigation.navigate('ChatList') },
      ]}
    />
  );
};

export default LandlordDashboardScreen;
