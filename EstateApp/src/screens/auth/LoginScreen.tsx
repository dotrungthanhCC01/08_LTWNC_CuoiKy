import { KeyboardAvoidingView, Pressable, Text, View } from 'react-native';
import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { Lock, Mail } from 'lucide-react-native';
import { FacebookIcon, GoogleIcon } from '../../components/icons/BrandIcons';
import Reveal from '../../components/common/Reveal';
import FormField from '../../components/common/FormField';
import EyeToggle from '../../components/common/EyeToggle';
import SocialButton from '../../components/common/SocialButton';
import PrimaryButton from '../../components/common/PrimaryButton';
import AuthHero from '../../components/common/AuthHero';
import DevRoleSwitch from '../../components/common/DevRoleSwitch';
import { COLORS } from '../../constants/colors';
import { AuthNavProp } from '../../navigation/types';

// Màn đăng nhập DÙNG CHUNG cho cả Khách và Chủ trọ — Hoàng – Module 2.
// Đăng nhập xong gọi useAuthStore.signIn(user) → RootNavigator tự mở giao diện theo user.role.
const LoginScreen = () => {
  const navigation = useNavigation<AuthNavProp>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  return (
    <View className="flex-1 pb-6" style={{ backgroundColor: COLORS.bg }}>
      {/* Không cuộn: ảnh đầu trang cao cố định, không bị co giãn khi bàn phím mở */}
      <KeyboardAvoidingView className="flex-1" behavior="padding">
        <AuthHero
          image={require('../../../assets/ImageHome5.jpg')}
          gradientId="loginFade"
        />

        <SafeAreaView edges={['bottom']} className="gap-5 px-6 pb-2 -mt-10">
          {/* Tiêu đề */}
          <Reveal delay={150} className="items-center gap-2">
            <Text className="text-[30px] text-[#1B181C] font-momo">
              Chào mừng trở lại
            </Text>
            <Text className="text-sm leading-5 text-center text-[#8A8A8A] font-jakarta px-4">
              Đăng nhập để tiếp tục hành trình tìm kiếm ngôi nhà mơ ước của bạn.
            </Text>
          </Reveal>

          {/* Form */}
          <Reveal delay={300} className="gap-4">
            <FormField
              label="Email"
              icon={Mail}
              value={email}
              onChangeText={setEmail}
              placeholder="Nhập địa chỉ email của bạn"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />
            <FormField
              label="Mật khẩu"
              icon={Lock}
              value={password}
              onChangeText={setPassword}
              placeholder="Nhập mật khẩu"
              secureTextEntry={!showPass}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              textContentType="password"
              right={
                <EyeToggle
                  visible={showPass}
                  onToggle={() => setShowPass(prev => !prev)}
                />
              }
            />
            <Pressable
              className="self-end"
              hitSlop={8}
              onPress={() => navigation.navigate('ForgotPassword')}
            >
              <Text className="text-sm text-[#1B181C] underline font-jakarta-semibold">
                Quên mật khẩu?
              </Text>
            </Pressable>
          </Reveal>

          {/* Nút đăng nhập */}
          <Reveal delay={450}>
            <PrimaryButton title="Đăng nhập" />
          </Reveal>

          <Reveal delay={550} className="flex-row items-center gap-3">
            <View className="flex-1 h-px bg-gray-300" />
            <Text className="text-sm text-gray-400 font-jakarta">
              hoặc tiếp tục với
            </Text>
            <View className="flex-1 h-px bg-gray-300" />
          </Reveal>

          {/* Mạng xã hội: 2 nút dài xếp dọc */}
          <Reveal delay={650} className="gap-3">
            <SocialButton icon={<GoogleIcon />} label="Tiếp tục với Google" />
            <SocialButton
              icon={<FacebookIcon />}
              label="Tiếp tục với Facebook"
            />
          </Reveal>

          {/* Đăng ký */}
          <Animated.View entering={FadeInUp.delay(800).duration(600)}>
            <View className="flex-row justify-center">
              <Text className="text-sm text-[#8A8A8A] font-jakarta">
                Bạn chưa có tài khoản?{' '}
              </Text>
              <Pressable
                hitSlop={8}
                onPress={() => navigation.navigate('Register')}
              >
                <Text className="text-sm text-[#1B181C] underline font-jakarta-semibold">
                  Đăng ký ngay
                </Text>
              </Pressable>
            </View>
            <DevRoleSwitch />
          </Animated.View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default LoginScreen;
