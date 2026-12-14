import { View, Text, Pressable, StyleSheet } from 'react-native';
import React, { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cssInterop } from 'nativewind';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { BlurView } from '@sbaiahmed1/react-native-blur';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import AppLogo from '../../components/common/AppLogo';
import { AuthNavProp } from '../../navigation/types';
import { useAuthStore } from '../../store/useAuthStore';

// SafeAreaView, BlurView là component bên ngoài → phải đăng ký để dùng được className
cssInterop(SafeAreaView, { className: 'style' });
cssInterop(BlurView, { className: 'style' });

const data = [
  {
    id: 1,
    img: require('../../../assets/ImageHome5.jpg'),
    feat: 'Tìm kiếm',
    title1: 'Ngôi nhà mơ ước',
    title2: 'của riêng bạn',
    desc: 'Khám phá hàng ngàn căn hộ, nhà phố và biệt thự phù hợp với phong cách sống của bạn - nhanh chóng, minh bạch và dễ dàng',
  },
  {
    id: 2,
    img: require('../../../assets/ImageHome2.jpg'),
    feat: 'Thuê nhà',
    title1: 'Không gian sống',
    title2: 'lý tưởng cho bạn',
    desc: 'Tìm kiếm phòng trọ, căn hộ cho thuê với vị trí thuận tiện, giá cả hợp lý và đầy đủ tiện nghi cho cuộc sống của bạn.',
  },
  {
    id: 3,
    img: require('../../../assets/ImageHome6.png'),
    feat: 'An cư',
    title1: 'Tổ ấm hạnh phúc',
    title2: 'bắt đầu từ đây',
    desc: 'Tìm kiếm căn hộ và nhà ở phù hợp với nhu cầu gia đình, vị trí thuận tiện cùng không gian sống thoải mái cho tương lai.',
  },
];

// Chấm chỉ báo trang: kéo dài/thu ngắn mượt khi đổi slide
const Dot = ({ active }: { active: boolean }) => {
  const style = useAnimatedStyle(() => ({
    width: withTiming(active ? 24 : 6, { duration: 300 }),
    opacity: withTiming(active ? 1 : 0.4, { duration: 300 }),
  }));
  return <Animated.View style={[styles.dot, style]} />;
};

// Landing page: màn đầu tiên khi mở app lần đầu (chưa đăng nhập)
const OnboardingScreen = () => {
  const navigation = useNavigation<AuthNavProp>();
  const finishOnboarding = useAuthStore(state => state.finishOnboarding);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Đánh dấu đã xem giới thiệu rồi mới chuyển màn → lần sau mở thẳng Đăng nhập
  const goTo = (screen: 'Login' | 'Register') => {
    finishOnboarding();
    navigation.navigate(screen);
  };
  const nextSlide = () => {
    setCurrentIndex(prevIndex => (prevIndex + 1) % data.length);
  };
  // const prevSlide = () => {
  //   setCurrentIndex(prevIndex => (prevIndex - 1 + data.length) % data.length);
  // };
  useEffect(() => {
    const timer = setInterval(() => {
      nextSlide();
    }, 5000);
    // Dọn interval khi component unmount / effect chạy lại, tránh chồng nhiều interval
    return () => clearInterval(timer);
  }, []);
  return (
    <View className="flex-1 bg-black">
      {/* Ảnh nền: phủ kín toàn bộ màn hình, nằm dưới nội dung */}
      {/* key đổi theo slide → ảnh cũ chạy exiting (mờ dần), ảnh mới chạy entering (hiện dần) */}
      <Animated.Image
        key={data[currentIndex].id}
        source={data[currentIndex].img}
        resizeMode="cover"
        entering={FadeIn.duration(900)}
        exiting={FadeOut.duration(900)}
        style={StyleSheet.absoluteFill}
      />

      {/* Lớp tối dần từ giữa xuống đáy để chữ dễ đọc, phía trên vẫn thấy rõ ảnh */}
      <View className="absolute inset-0">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#000" stopOpacity="0.35" />
              <Stop offset="0.35" stopColor="#000" stopOpacity="0" />
              <Stop offset="0.55" stopColor="#000" stopOpacity="0.25" />
              <Stop offset="1" stopColor="#000" stopOpacity="0.9" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#fade)" />
        </Svg>
      </View>

      <SafeAreaView className="flex-1 px-6 pb-4" edges={['top', 'bottom']}>
        {/* Thanh trên: logo + bỏ qua */}
        <View className="flex-row items-center justify-between pt-2">
          <AppLogo />

          <Pressable
            onPress={() => goTo('Login')}
            className="px-4 py-2 rounded-full bg-white/15 active:bg-white/30"
          >
            <Text className="text-sm font-medium text-white">Bỏ qua</Text>
          </Pressable>
        </View>

        {/* Đẩy nội dung xuống đáy */}
        <View className="flex-1" />

        {/* Nội dung chính */}
        <View>
          {/* key đổi theo slide → từng dòng chữ trượt lên lần lượt (delay tăng dần) */}
          <View key={data[currentIndex].id}>
            <Animated.View entering={FadeInDown.duration(600)}>
              <Text className="text-2xl italic font-light text-white/90">
                {data[currentIndex].feat}
              </Text>
            </Animated.View>
            <Animated.View entering={FadeInDown.duration(600).delay(100)}>
              <Text className="mt-1 text-4xl font-bold leading-tight text-white">
                {data[currentIndex].title1}
              </Text>
            </Animated.View>
            <Animated.View entering={FadeInDown.duration(600).delay(200)}>
              <Text className="text-4xl font-bold leading-tight text-white">
                {data[currentIndex].title2}
              </Text>
            </Animated.View>
            <Animated.View entering={FadeInDown.duration(600).delay(300)}>
              <Text className="mt-4 text-base leading-6 text-white/70">
                {data[currentIndex].desc}
              </Text>
            </Animated.View>
          </View>

          {/* Chỉ báo trang */}
          <View className="flex-row items-center justify-start gap-2 mt-6">
            {data.map((item, index) => (
              <Dot key={item.id} active={index === currentIndex} />
            ))}
          </View>

          {/* Nút bắt đầu */}
          {/* Người mới → đăng ký (chọn vai trò Khách / Chủ trọ ở màn Đăng ký) */}
          <Pressable
            onPress={() => goTo('Register')}
            className="items-center justify-center px-1 py-3 mx-10 mt-5 bg-white rounded-xl active:bg-white/80"
          >
            <Text className="text-xl font-semibold text-black">
              Bắt đầu ngay
            </Text>
          </Pressable>

          {/* Nút đăng nhập dạng kính mờ: BlurView làm mờ ảnh phía sau nút */}
          {/* Dùng View wrapper với inline style borderRadius + overflow để clip BlurView chính xác */}
          <Pressable
            onPress={() => goTo('Login')}
            className="mx-10 mt-5 mb-5 active:opacity-80"
          >
            <View style={styles.glassButton}>
              <BlurView
                blurType="light"
                blurAmount={20}
                style={StyleSheet.absoluteFill}
              />
              <Text className="text-xl font-semibold text-white">
                Đăng Nhập
              </Text>
            </View>
          </Pressable>

          {/* Đăng nhập */}
          <View className="flex-row justify-center mt-5">
            <Text className="text-sm text-white/70">Đã có tài khoản? </Text>
            <Pressable onPress={() => goTo('Login')}>
              <Text className="text-sm font-semibold text-white underline">
                Đăng nhập
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  dot: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
  },
  // borderRadius + overflow đặt bằng style (không qua className) để clip BlurView chính xác
  glassButton: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
});

export default OnboardingScreen;
