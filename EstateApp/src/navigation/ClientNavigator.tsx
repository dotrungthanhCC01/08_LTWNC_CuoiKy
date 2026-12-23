import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ClientStackParamList } from './types';
import ClientTabNavigator from './ClientTabNavigator';
import PropertyDetailScreen from '../features/listings/screens/PropertyDetailScreen';
import ImageGalleryScreen from '../features/listings/screens/ImageGalleryScreen';
import DepositConfirmationScreen from '../features/deposits/screens/DepositConfirmationScreen';
import PaymentQRScreen from '../features/deposits/screens/PaymentQRScreen';
import PaymentResultScreen from '../features/deposits/screens/PaymentResultScreen';
import TransactionsScreen from '../features/deposits/screens/TransactionsScreen';
import TransactionDetailScreen from '../features/deposits/screens/TransactionDetailScreen';
import EditProfileScreen from '../features/profile/screens/EditProfileScreen';
import ChangePasswordScreen from '../features/profile/screens/ChangePasswordScreen';
import AppInfoScreen from '../features/profile/screens/AppInfoScreen';
import ViewingsScreen from '../features/viewings/screens/ViewingsScreen';
import MyRentalsScreen from '../features/deposits/screens/MyRentalsScreen';
import NotificationsScreen from '../features/notifications/screens/NotificationsScreen';
import NotificationDetailScreen from '../features/notifications/screens/NotificationDetailScreen';
import ChatListScreen from '../features/chat/screens/ChatListScreen';
import ChatRoomScreen from '../features/chat/screens/ChatRoomScreen';

import { useWalletStore } from '../features/wallet/store/useWalletStore';
import { useFavoriteStore } from '../features/favorites/store/useFavoriteStore';

const Stack = createNativeStackNavigator<ClientStackParamList>();

const ClientNavigator = () => {
  useEffect(() => {
    const { load, reset } = useFavoriteStore.getState();
    load();
    return () => {
      reset();
      useWalletStore.getState().reset();
    };
  }, []);

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="ClientTabs" component={ClientTabNavigator} />

      <Stack.Screen name="PropertyDetail" component={PropertyDetailScreen} />
      <Stack.Screen name="ImageGallery" component={ImageGalleryScreen} options={{ animation: 'fade' }} />

      <Stack.Screen name="DepositConfirmation" component={DepositConfirmationScreen} />
      <Stack.Screen name="PaymentQR" component={PaymentQRScreen} />
      <Stack.Screen name="PaymentResult" component={PaymentResultScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Transactions" component={TransactionsScreen} />
      <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} />

      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="AppInfo" component={AppInfoScreen} />
      <Stack.Screen name="Viewings" component={ViewingsScreen} />
      <Stack.Screen name="MyRentals" component={MyRentalsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="NotificationDetail" component={NotificationDetailScreen} />
      <Stack.Screen name="ChatList" component={ChatListScreen} />
      <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
    </Stack.Navigator>
  );
};

export default ClientNavigator;
