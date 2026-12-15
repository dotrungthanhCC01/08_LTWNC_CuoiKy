import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { UserRound } from 'lucide-react-native';
import PlaceholderScreen, {
  PlaceholderLink,
} from '../../../shared/components/PlaceholderScreen';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { endSession } from '../../auth/utils/session';
import { ClientNavProp, LandlordNavProp } from '../../../navigation/types';

// Dùng chung 2 role — Hoàng – Module 2
// Client: tab "Hồ sơ" | Landlord: mở từ Dashboard
const ProfileScreen = () => {
  const user = useAuthStore(state => state.user);
  const isLandlord = user?.role === 'LANDLORD';

  // Cùng 1 object navigation, khai báo 2 kiểu để navigate đúng route của từng role
  const clientNav = useNavigation<ClientNavProp>();
  const landlordNav = useNavigation<LandlordNavProp>();

  const links: PlaceholderLink[] = [
    { label: 'Edit Profile', onPress: () => clientNav.navigate('EditProfile') },
    {
      label: 'Change Password',
      onPress: () => clientNav.navigate('ChangePassword'),
    },
    {
      label: 'Notifications',
      onPress: () => clientNav.navigate('Notifications'),
    },
    isLandlord
      ? {
          label: 'Withdrawal History',
          onPress: () => landlordNav.navigate('WithdrawalHistory'),
        }
      : {
          label: 'Transactions',
          onPress: () => clientNav.navigate('Transactions'),
        },
    // Đăng xuất → RootNavigator tự quay về màn Đăng nhập (để thử đổi role)
    { label: 'Đăng xuất', onPress: endSession },
  ];

  return (
    <PlaceholderScreen
      inTab={!isLandlord}
      title="Hồ sơ"
      icon={UserRound}
      owner="Hoàng – Module 2"
      description="Xem thông tin cá nhân"
      links={links}
    />
  );
};

export default ProfileScreen;
