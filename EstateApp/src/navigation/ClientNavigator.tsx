import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ClientStackParamList } from './types';
import ClientTabNavigator from './ClientTabNavigator';
// Module 1 – Thành
import FilterScreen from '../screens/client/FilterScreen';
import PropertyListScreen from '../screens/client/PropertyListScreen';
import { PropertyDetailScreen } from '../screens/client/PropertyDetailScreen';
import ImageGalleryScreen from '../screens/client/ImageGalleryScreen';
// Module 2 – Hoàng
import DepositConfirmationScreen from '../screens/client/DepositConfirmationScreen';
import PaymentQRScreen from '../screens/client/PaymentQRScreen';
import PaymentResultScreen from '../screens/client/PaymentResultScreen';
import TransactionsScreen from '../screens/client/TransactionsScreen';
import TransactionDetailScreen from '../screens/client/TransactionDetailScreen';
// Dùng chung
import ProfileScreen from '../screens/shared/ProfileScreen';
import EditProfileScreen from '../screens/shared/EditProfileScreen';
import ChangePasswordScreen from '../screens/shared/ChangePasswordScreen';
import NotificationsScreen from '../screens/shared/NotificationsScreen';
import NotificationDetailScreen from '../screens/shared/NotificationDetailScreen';

const Stack = createNativeStackNavigator<ClientStackParamList>();

// Giao diện người mua / người thuê (role TENANT):
// tab ở dưới cùng, các màn con mở đè lên tab (ẩn thanh tab)
const ClientNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="ClientTabs" component={ClientTabNavigator} />

      <Stack.Screen name="Filter" component={FilterScreen} options={{ animation: 'slide_from_bottom' }} />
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
    </Stack.Navigator>
  );
};

export default ClientNavigator;
