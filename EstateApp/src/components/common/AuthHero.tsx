import React, { useEffect } from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import AppLogo from './AppLogo';
import { COLORS } from '../../constants/colors';

interface AuthHeroProps {
  image: ImageSourcePropType;
  // id của gradient phải khác nhau giữa các màn còn sống cùng lúc trong stack
  gradientId: string;
  onSkip?: () => void;
}

// Ảnh đầu trang của nhóm màn tài khoản (Login, Register, Forgot Password):
// cao cố định 300px, bo góc dưới ở khung để cắt cả ảnh zoom lẫn gradient
const AuthHero = ({ image, gradientId, onSkip }: AuthHeroProps) => {
  // Ảnh đầu trang phóng to rồi thu dần về kích thước thật
  const zoom = useSharedValue(1.25);
  useEffect(() => {
    zoom.value = withTiming(1, {
      duration: 1800,
      easing: Easing.out(Easing.cubic),
    });
  }, [zoom]);
  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ scale: zoom.value }],
  }));

  return (
    <View className="h-[300px] overflow-hidden rounded-b-3xl">
      <Animated.View style={[StyleSheet.absoluteFill, zoomStyle]}>
        <Image
          source={image}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <View style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#000" stopOpacity="0.45" />
              <Stop offset="0.4" stopColor="#000" stopOpacity="0" />
              <Stop offset="0.75" stopColor={COLORS.bg} stopOpacity="0.4" />
              <Stop offset="1" stopColor={COLORS.bg} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
        </Svg>
      </View>

      {/* Thanh trên: logo + bỏ qua (giống Onboarding) */}
      <SafeAreaView edges={['top']} className="px-6">
        <Animated.View entering={FadeIn.delay(300).duration(800)}>
          <View className="flex-row items-center justify-between pt-2">
            <AppLogo />
            <Pressable
              onPress={onSkip}
              className="px-4 py-2 rounded-full bg-white/15 active:bg-white/30"
            >
              <Text className="text-sm text-white font-jakarta-semibold">
                Bỏ qua
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
};

export default AuthHero;
