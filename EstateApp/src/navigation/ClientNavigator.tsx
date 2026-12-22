import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ClientStackParamList } from './types';
import ClientTabNavigator from './ClientTabNavigator';
// Module 1 – Thành
import PropertyListScreen from '../features/listings/screens/PropertyListScreen';
import PropertyDetailScreen from '../features/listings/screens/PropertyDetailScreen';
import ImageGalleryScreen from '../features/listings/screens/ImageGalleryScreen';
// Module 2 – Hoàng
import DepositConfirmationScreen from '../features/deposits/screens/DepositConfirmationScreen';
import PaymentQRScreen from '../features/deposits/screens/PaymentQRScreen';
import PaymentResultScreen from '../features/deposits/screens/PaymentResultScreen';
import TransactionsScreen from '../features/deposits/screens/TransactionsScreen';
import TransactionDetailScreen from '../features/deposits/screens/TransactionDetailScreen';
// Dùng chung
import ProfileScreen from '../features/profile/screens/ProfileScreen';
import EditProfileScreen from '../features/profile/screens/EditProfileScreen';
import ChangePasswordScreen from '../features/profile/screens/ChangePasswordScreen';
import NotificationsScreen from '../features/notifications/screens/NotificationsScreen';
import NotificationDetailScreen from '../features/notifications/screens/NotificationDetailScreen';
import ChatListScreen from '../features/chat/screens/ChatListScreen';
import ChatRoomScreen from '../features/chat/screens/ChatRoomScreen';

import { useFavoriteStore } from '../features/favorites/store/useFavoriteStore';

const Stack = createNativeStackNavigator<ClientStackParamList>();

// Giao diện người mua / người thuê (role TENANT):
// tab ở dưới cùng, các màn con mở đè lên tab (ẩn thanh tab)
const ClientNavigator = () => {
  // Vào giao diện khách → tải danh sách yêu thích 1 lần cho mọi trái tim; đăng xuất thì dọn
  useEffect(() => {
    const { load, reset } = useFavoriteStore.getState();
    load();
    return reset;
  }, []);

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="ClientTabs" component={ClientTabNavigator} />

      <Stack.Screen name="PropertyList" component={PropertyListScreen} />
      <Stack.Screen name="PropertyDetail" component={PropertyDetailScreen} />
      <Stack.Screen name="ImageGallery" component={ImageGalleryScreen} options={{ animation: 'fade' }} />

      <Stack.Screen name="DepositConfirmation" component={DepositConfirmationScreen} />
      <Stack.Screen name="PaymentQR" component={PaymentQRScreen} />
      {/* Không cho vuốt quay lại từ màn kết quả, tránh quay về QR đã thanh toán */}
      <Stack.Screen name="PaymentResult" component={PaymentResultScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Transactions" component={TransactionsScreen} />
      <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} />

      {/* Profile của Client nằm ở tab, route này để màn dùng chung navigate được */}
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="NotificationDetail" component={NotificationDetailScreen} />
      <Stack.Screen name="ChatList" component={ChatListScreen} />
      <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
    </Stack.Navigator>
  );
};

export default ClientNavigator;
