import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '../store/useAuthStore';
import SplashScreen from '../screens/auth/SplashScreen';
import AuthNavigator from './AuthNavigator';
import ClientNavigator from './ClientNavigator';
import LandlordNavigator from './LandlordNavigator';

// Điểm chia luồng của cả app:
//   đang khởi tạo        → Splash
//   chưa đăng nhập       → AuthNavigator (Onboarding, Login, Register...) — chung 2 role
//   role = LANDLORD      → LandlordNavigator (giao diện chủ trọ)
//   role = TENANT        → ClientNavigator (giao diện người thuê / mua)
// Đăng nhập / đăng xuất chỉ cần đổi user trong useAuthStore, không cần navigate tay:
// navigator đổi theo → React Navigation tự dọn lịch sử màn cũ (không back về Login được).
const RootNavigator = () => {
  const { user, isBooting, bootstrap } = useAuthStore();

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  if (isBooting) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      {!user ? (
        <AuthNavigator />
      ) : user.role === 'LANDLORD' ? (
        <LandlordNavigator />
      ) : (
        <ClientNavigator />
      )}
    </NavigationContainer>
  );
};

export default RootNavigator;
