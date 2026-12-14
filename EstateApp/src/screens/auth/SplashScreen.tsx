import { ActivityIndicator, Text, View } from 'react-native';
import React from 'react';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import AppLogo from '../../components/common/AppLogo';
import { COLORS } from '../../constants/colors';

// Màn khởi động: hiện trong lúc useAuthStore.bootstrap() kiểm tra phiên đăng nhập.
// Không nằm trong navigator nào — RootNavigator render thẳng khi isBooting = true.
// Phụ trách: Thành (theo phân công Module 2)
const SplashScreen = () => {
  return (
    <View className="items-center justify-center flex-1 bg-[#1B181C]">
      <Animated.View entering={ZoomIn.duration(700).springify().damping(12)}>
        <AppLogo size="lg" />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).duration(600)}>
        <Text className="mt-4 text-sm text-white/60 font-jakarta">
          Tìm ngôi nhà mơ ước của bạn
        </Text>
      </Animated.View>

      {/* Vòng quay nằm sát đáy, báo app đang khởi tạo */}
      <Animated.View
        entering={FadeIn.delay(600).duration(600)}
        className="absolute bottom-16"
      >
        <ActivityIndicator color={COLORS.surface} />
      </Animated.View>
    </View>
  );
};

export default SplashScreen;
