import React from 'react';
import {Alert,Pressable,ScrollView,StyleSheet,Text,View,} from 'react-native';
import {SafeAreaView,
} from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {Bell,Headset,History,KeyRound,LogOut,Receipt,UserPen,
} from 'lucide-react-native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import ProfileCard from '../components/ProfileCard';
import MenuRow, { MenuItem } from '../components/MenuRow';
import { COLORS } from '../../../shared/theme/colors';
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

  const initial = user?.fullName.trim().charAt(0).toUpperCase() || '?';

  // Card "Tài khoản": các màn liên quan tới tài khoản
  const accountMenu: MenuItem[] = [
    {
      label: 'Thông tin cá nhân',
      icon: UserPen,
      onPress: () => clientNav.navigate('EditProfile'),
    },
    {
      label: 'Đổi mật khẩu',
      icon: KeyRound,
      onPress: () => clientNav.navigate('ChangePassword'),
    },
    {
      label: 'Thông báo',
      icon: Bell,
      onPress: () => clientNav.navigate('Notifications'),
    },
    isLandlord
      ? {
          label: 'Lịch sử rút tiền',
          icon: History,
          onPress: () => landlordNav.navigate('WithdrawalHistory'),
        }
      : {
          label: 'Lịch sử giao dịch',
          icon: Receipt,
          onPress: () => clientNav.navigate('Transactions'),
        },
  ];

  // Tạm thời: chưa có màn chat. Có màn rồi thì đổi thành navigate tới route chat
  const openSupport = () =>
    Alert.alert('Hỗ trợ', 'Tính năng chat hỗ trợ sẽ có ở bản sau.');

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScreenHeader title="Hồ sơ" showBack={isLandlord ? undefined : false} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* ── Phần đầu: avatar bên trái, tên + vai trò bên phải ── */}
        <View style={styles.top}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.topInfo}>
            <Text style={styles.name} numberOfLines={1}>
              {user?.fullName}
            </Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {isLandlord ? 'Chủ nhà' : 'Người thuê'}
              </Text>
            </View>
          </View>
        </View>

        <ProfileCard title="Tài khoản">
          {accountMenu.map((item, index) => (
            <MenuRow
              key={item.label}
              item={item}
              last={index === accountMenu.length - 1}
            />
          ))}
        </ProfileCard>

        <ProfileCard title="Về ứng dụng">
          <MenuRow
            item={{ label: 'Hỗ trợ', icon: Headset, onPress: openSupport }}
            last
          />
        </ProfileCard>

        {/* ── Đăng xuất → RootNavigator tự quay về màn Đăng nhập ── */}
        <Pressable onPress={endSession}>
          {({ pressed }) => (
            <View style={[styles.logout, pressed && styles.pressed]}>
              <LogOut size={20} color={COLORS.destructive} />
              <Text style={styles.logoutText}>Đăng xuất</Text>
            </View>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 16,
  },

  // Phần đầu
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 8,
  },
  // Cột bên phải avatar: tên ở trên, nhãn vai trò ở dưới
  topInfo: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 6,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 32,
    color: COLORS.foreground,
    fontFamily: 'PlusJakartaSans-Bold',
  },
  name: {
    fontSize: 20,
    color: COLORS.foreground,
    fontFamily: 'PlusJakartaSans-Bold',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.secondary,
  },
  badgeText: {
    fontSize: 12,
    color: COLORS.mutedForeground,
    fontFamily: 'PlusJakartaSans-Medium',
  },

  pressed: {
    opacity: 0.6,
  },

  // Đăng xuất
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 24,
    backgroundColor: COLORS.card,
  },
  logoutText: {
    fontSize: 16,
    color: COLORS.destructive,
    fontFamily: 'PlusJakartaSans-SemiBold',
  },
});

export default ProfileScreen;
