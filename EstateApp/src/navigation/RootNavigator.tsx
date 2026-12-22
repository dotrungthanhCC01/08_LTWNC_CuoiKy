import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '../features/auth/store/useAuthStore';
import { restoreSession } from '../features/auth/utils/session';
import SplashScreen from '../features/auth/screens/SplashScreen';
import AuthNavigator from './AuthNavigator';
import ClientNavigator from './ClientNavigator';
import LandlordNavigator from './LandlordNavigator';
import { useRealtime } from './useRealtime';

// Điểm chia luồng của cả app:
//   đang khởi tạo        → Splash
//   chưa đăng nhập       → AuthNavigator (Onboarding, Login, Register...) — chung 2 role
//   role = LANDLORD      → LandlordNavigator (giao diện chủ trọ)
//   role = TENANT        → ClientNavigator (giao diện người thuê / mua)
// Đăng nhập / đăng xuất chỉ cần đổi user trong useAuthStore, không cần navigate tay:
// navigator đổi theo → React Navigation tự dọn lịch sử màn cũ (không back về Login được).
const RootNavigator = () => {
  const user = useAuthStore(state => state.user);
  const isBooting = useAuthStore(state => state.isBooting);

  // Mở app: đọc phiên đã lưu + hỏi lại BE (GET /auth/me) trong lúc hiện Splash
  useEffect(() => {
    restoreSession();
  }, []);

  // Chat + thông báo realtime: mở socket khi có user, đóng khi đăng xuất
  useRealtime(isBooting ? undefined : user?.id);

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
