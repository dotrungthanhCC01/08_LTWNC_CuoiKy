import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { useNavigation } from '@react-navigation/native';
import {
  Bell,
  CalendarDays,
  FileText,
  Headset,
  House,
  History,
  KeyRound,
  LogOut,
  Receipt,
  WalletCards,
  UserPen,
} from 'lucide-react-native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import MenuRow, { MenuItem } from '../components/MenuRow';
import BankAccountRow from '../components/BankAccountRow';
import { COLORS } from '../../../shared/theme/colors';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { endSession } from '../../auth/utils/session';
import { ClientNavProp, LandlordNavProp } from '../../../navigation/types';
import Card from '../../../shared/components/Card';
import MediaHeader from '../../../shared/components/MediaHeader';

const ProfileScreen = () => {
  const user = useAuthStore(state => state.user);
  const isLandlord = user?.role === 'LANDLORD';
  const insets = useSafeAreaInsets();
  const bottomSpace = getTabBarSpace(insets.bottom);

  const clientNav = useNavigation<ClientNavProp>();
  const landlordNav = useNavigation<LandlordNavProp>();

  const initial = user?.fullName.trim().charAt(0).toUpperCase() || '?';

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
    ...(isLandlord
      ? [
          {
            label: 'Lịch sử rút tiền',
            icon: History,
            onPress: () => landlordNav.navigate('WithdrawalHistory'),
          },
          {
            label: 'Lịch sử biến động',
            icon: WalletCards,
            onPress: () => landlordNav.navigate('WalletHistory'),
          },
        ]
      : [
          {
            label: 'Lịch sử giao dịch',
            icon: Receipt,
            onPress: () => clientNav.navigate('Transactions'),
          },
        ]),
  ];

  const activityMenu: MenuItem[] = [
    {
      label: 'Lịch xem nhà',
      icon: CalendarDays,
      onPress: () => clientNav.navigate('Viewings'),
    },
    ...(isLandlord
      ? []
      : [
          {
            label: 'Quản lý BĐS',
            icon: House,
            onPress: () => clientNav.navigate('MyRentals'),
          },
        ]),
  ];

  const aboutMenu: MenuItem[] = [
    {
      label: 'Hỗ trợ',
      icon: Headset,
      onPress: () => clientNav.navigate('AppInfo', { kind: 'support' }),
    },
    {
      label: 'Điều khoản dịch vụ',
      icon: FileText,
      onPress: () => clientNav.navigate('AppInfo', { kind: 'terms' }),
    },
  ];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScreenHeader title={isLandlord ? 'Tài khoản' : 'Hồ sơ'} showBack={false} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}
      >
        <Card>
          <View style={styles.top}>
            <MediaHeader
              title={user?.fullName ?? ''}
              media={
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{initial}</Text>
                </View>
              }
            >
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {isLandlord ? 'Chủ nhà' : 'Người thuê'}
                </Text>
              </View>
            </MediaHeader>
          </View>
        </Card>

        <Card title="Hoạt động">
          {activityMenu.map((item, index) => (
            <MenuRow
              key={item.label}
              item={item}
              last={index === activityMenu.length - 1}
            />
          ))}
        </Card>

        <Card title="Tài khoản nhận tiền">
          <BankAccountRow
            hint={
              isLandlord
                ? 'Nhận tiền khi rút tiền cọc của khách'
                : 'Nhận lại 70% tiền cọc khi yêu cầu hoàn'
            }
          />
        </Card>

        <Card title="Tài khoản">
          {accountMenu.map((item, index) => (
            <MenuRow
              key={item.label}
              item={item}
              last={index === accountMenu.length - 1}
            />
          ))}
        </Card>

        <Card title="Về ứng dụng">
          {aboutMenu.map((item, index) => (
            <MenuRow
              key={item.label}
              item={item}
              last={index === aboutMenu.length - 1}
            />
          ))}
        </Card>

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

  top: {
    paddingBottom: 12,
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
