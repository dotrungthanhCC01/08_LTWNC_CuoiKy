import React from 'react';
import { View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  LucideIcon,
  Plus,
  Wallet,
} from 'lucide-react-native';
import { LandlordTabParamList } from './types';
import TabIcon from '../shared/components/TabIcon';
import { TAB_BAR_GAP, TAB_BAR_HEIGHT } from '../shared/theme/layout';
import { COLORS } from '../shared/theme/colors';
import LandlordDashboardScreen from '../features/landlord/screens/LandlordDashboardScreen';
import MyPropertiesScreen from '../features/landlord/screens/MyPropertiesScreen';
import OrdersScreen from '../features/landlord/screens/OrdersScreen';
import WalletScreen from '../features/wallet/screens/WalletScreen';

const Tab = createBottomTabNavigator<LandlordTabParamList>();

// Tab "+" không có nội dung riêng: bấm vào bị chặn và mở CreateProperty toàn màn hình
const EmptyScreen = () => null;

// Icon tab thường: đang chọn → ô trắng icon đen (ngược lại với Client)
const renderIcon =
  (Icon: LucideIcon) =>
  ({ focused }: { focused: boolean }) =>
    (
      <TabIcon focused={focused} dotColor="#F8FAFC">
        <View className={`${focused ? 'bg-white rounded-xl p-1.5' : ''}`}>
          <Icon color={focused ? COLORS.dark : '#6B6B6B'} />
        </View>
      </TabIcon>
    );

// Nút "+" giữa: tròn trắng nổi lên, viền trùng màu nền màn hình
const renderCreateIcon = () => (
  <View className="bg-white w-20 h-20 rounded-full flex items-center justify-center border-[8px] border-background -mt-10">
    <Plus size={30} color={COLORS.dark} />
  </View>
);

// Thanh tab của Landlord (chủ trọ): NỀN TỐI để khác hẳn giao diện Client,
// cùng kích thước / vị trí nổi như Client để dùng chung getTabBarSpace()
export const LandlordTabNavigator = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="DashboardTab"
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          position: 'absolute',
          height: TAB_BAR_HEIGHT,
          // Dùng margin (không dùng padding) để đẩy cả thanh lên khỏi thanh vuốt home
          marginBottom: insets.bottom + TAB_BAR_GAP,
          marginHorizontal: 20,
          paddingBottom: 0,
          paddingTop: 12,
          borderRadius: 24,
          backgroundColor: COLORS.dark,
          borderTopWidth: 0, // bỏ viền xám mặc định, lộ rõ trên nền tối
        },
        tabBarItemStyle: {
          justifyContent: 'center',
          alignItems: 'center',
          height: 68,
        },
      }}
    >
      {/* 1. Tổng quan */}
      <Tab.Screen
        name="DashboardTab"
        component={LandlordDashboardScreen}
        options={{ tabBarIcon: renderIcon(LayoutDashboard) }}
      />

      {/* 2. Tin đăng */}
      <Tab.Screen
        name="PropertiesTab"
        component={MyPropertiesScreen}
        options={{ tabBarIcon: renderIcon(Building2) }}
      />

      {/* 3. NÚT GIỮA "+" */}
      <Tab.Screen
        name="CreateTab"
        component={EmptyScreen}
        options={{ tabBarIcon: renderCreateIcon }}
        listeners={({ navigation }) => ({
          tabPress: e => {
            // Chặn chuyển tab, mở màn đăng tin ở stack cha (đè lên cả thanh tab)
            e.preventDefault();
            navigation.getParent()?.navigate('CreateProperty');
          },
        })}
      />

      {/* 4. Đơn cọc */}
      <Tab.Screen
        name="OrdersTab"
        component={OrdersScreen}
        options={{ tabBarIcon: renderIcon(ClipboardList) }}
      />

      {/* 5. Ví */}
      <Tab.Screen
        name="WalletTab"
        component={WalletScreen}
        options={{ tabBarIcon: renderIcon(Wallet) }}
      />
    </Tab.Navigator>
  );
};

export default LandlordTabNavigator;
