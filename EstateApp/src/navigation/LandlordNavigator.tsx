import React, { useEffect } from 'react';
import { useLandlordDepositStore } from '../features/landlord/store/useLandlordDepositStore';
import { useMyListingStore } from '../features/landlord/store/useMyListingStore';
import { useWalletStore } from '../features/wallet/store/useWalletStore';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LandlordStackParamList } from './types';
import LandlordTabNavigator from './LandlordTabNavigator';
import CreatePropertyScreen from '../features/landlord/screens/CreatePropertyScreen';
import EditPropertyScreen from '../features/landlord/screens/EditPropertyScreen';
import PropertyManagementDetailScreen from '../features/landlord/screens/PropertyManagementDetailScreen';
import OrderDetailScreen from '../features/landlord/screens/OrderDetailScreen';
import WalletHistoryScreen from '../features/wallet/screens/WalletHistoryScreen';
import WithdrawScreen from '../features/wallet/screens/WithdrawScreen';
import WithdrawalHistoryScreen from '../features/wallet/screens/WithdrawalHistoryScreen';
import BankAccountScreen from '../features/wallet/screens/BankAccountScreen';
import EditProfileScreen from '../features/profile/screens/EditProfileScreen';
import ChangePasswordScreen from '../features/profile/screens/ChangePasswordScreen';
import AppInfoScreen from '../features/profile/screens/AppInfoScreen';
import ViewingsScreen from '../features/viewings/screens/ViewingsScreen';
import NotificationsScreen from '../features/notifications/screens/NotificationsScreen';
import NotificationDetailScreen from '../features/notifications/screens/NotificationDetailScreen';
import ChatListScreen from '../features/chat/screens/ChatListScreen';
import ChatRoomScreen from '../features/chat/screens/ChatRoomScreen';

const Stack = createNativeStackNavigator<LandlordStackParamList>();

const LandlordNavigator = () => {
  useEffect(
    () => () => {
      useLandlordDepositStore.getState().reset();
      useMyListingStore.getState().reset();
      useWalletStore.getState().reset();
    },
    [],
  );

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="LandlordTabs" component={LandlordTabNavigator} />

      <Stack.Screen name="CreateProperty" component={CreatePropertyScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="EditProperty" component={EditPropertyScreen} />
      <Stack.Screen name="PropertyManagementDetail" component={PropertyManagementDetailScreen} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
      <Stack.Screen name="WalletHistory" component={WalletHistoryScreen} />
      <Stack.Screen name="Withdraw" component={WithdrawScreen} />
      <Stack.Screen name="WithdrawalHistory" component={WithdrawalHistoryScreen} />
      <Stack.Screen name="BankAccount" component={BankAccountScreen} />

      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="AppInfo" component={AppInfoScreen} />
      <Stack.Screen name="Viewings" component={ViewingsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="NotificationDetail" component={NotificationDetailScreen} />
      <Stack.Screen name="ChatList" component={ChatListScreen} />
      <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
    </Stack.Navigator>
  );
};

export default LandlordNavigator;
