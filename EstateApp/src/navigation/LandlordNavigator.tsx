import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LandlordStackParamList } from './types';
import LandlordTabNavigator from './LandlordTabNavigator';
// Module 3 – Thông
import CreatePropertyScreen from '../screens/landlord/CreatePropertyScreen';
import EditPropertyScreen from '../screens/landlord/EditPropertyScreen';
import PropertyManagementDetailScreen from '../screens/landlord/PropertyManagementDetailScreen';
import OrderDetailScreen from '../screens/landlord/OrderDetailScreen';
import WalletHistoryScreen from '../screens/landlord/WalletHistoryScreen';
import WithdrawScreen from '../screens/landlord/WithdrawScreen';
import WithdrawalHistoryScreen from '../screens/landlord/WithdrawalHistoryScreen';
// Dùng chung
import ProfileScreen from '../screens/shared/ProfileScreen';
import EditProfileScreen from '../screens/shared/EditProfileScreen';
import ChangePasswordScreen from '../screens/shared/ChangePasswordScreen';
import NotificationsScreen from '../screens/shared/NotificationsScreen';
import NotificationDetailScreen from '../screens/shared/NotificationDetailScreen';

const Stack = createNativeStackNavigator<LandlordStackParamList>();

// Giao diện chủ nhà / chủ trọ (role LANDLORD)
const LandlordNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="LandlordTabs" component={LandlordTabNavigator} />

      {/* Đăng tin mở từ dưới lên như 1 form riêng (nút "+" giữa thanh tab) */}
      <Stack.Screen name="CreateProperty" component={CreatePropertyScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="EditProperty" component={EditPropertyScreen} />
      <Stack.Screen name="PropertyManagementDetail" component={PropertyManagementDetailScreen} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
      <Stack.Screen name="WalletHistory" component={WalletHistoryScreen} />
      <Stack.Screen name="Withdraw" component={WithdrawScreen} />
      <Stack.Screen name="WithdrawalHistory" component={WithdrawalHistoryScreen} />

      {/* Landlord không có tab Hồ sơ: mở từ avatar ở Dashboard */}
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="NotificationDetail" component={NotificationDetailScreen} />
    </Stack.Navigator>
  );
};

export default LandlordNavigator;
