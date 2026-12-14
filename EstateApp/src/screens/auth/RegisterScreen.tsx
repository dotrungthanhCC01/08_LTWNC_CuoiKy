import { KeyboardAvoidingView, Pressable, Text, View } from 'react-native';
import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { Lock, Mail, CircleCheck, ShieldCheck } from 'lucide-react-native';
import { FacebookIcon, GoogleIcon } from '../../components/icons/BrandIcons';
import Reveal from '../../components/common/Reveal';
import FormField from '../../components/common/FormField';
import EyeToggle from '../../components/common/EyeToggle';
import SocialButton from '../../components/common/SocialButton';
import PrimaryButton from '../../components/common/PrimaryButton';
import AuthHero from '../../components/common/AuthHero';
import { COLORS } from '../../constants/colors';
import { AuthNavProp } from '../../navigation/types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Hoàng – Module 2
const RegisterScreen = () => {
  const navigation = useNavigation<AuthNavProp>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  // Chỉ hiện lỗi "trống" sau khi người dùng đã bấm Đăng ký
  const [submitted, setSubmitted] = useState(false);

  const emailError =
    submitted && !email
      ? 'Vui lòng nhập email'
      : email && !EMAIL_REGEX.test(email.trim())
      ? 'Email không hợp lệ'
      : undefined;
  const passwordError =
    submitted && !password
      ? 'Vui lòng nhập mật khẩu'
      : password && password.length < 6
      ? 'Mật khẩu cần ít nhất 6 ký tự'
      : undefined;
  const confirmError =
    submitted && !confirm
      ? 'Vui lòng nhập lại mật khẩu'
      : confirm && confirm !== password
      ? 'Mật khẩu nhập lại không khớp'
      : undefined;
  const confirmMatched = !!confirm && confirm === password;

  const handleRegister = () => {
    setSubmitted(true);
    if (!email || !password || !confirm) return;
    if (emailError || passwordError || confirmError) return;
    // TODO: gọi API đăng ký
  };

  return (
    <View className="flex-1" style={{ backgroundColor: COLORS.bg }}>
      {/* Không cuộn: ảnh đầu trang cao cố định, không bị co giãn khi bàn phím mở */}
      <KeyboardAvoidingView className="flex-1" behavior="padding">
        <AuthHero
          image={require('../../../assets/ImageHome2.jpg')}
          gradientId="registerFade"
        />

        <SafeAreaView edges={['bottom']} className="gap-5 px-6 pb-2 ">
          {/* Tiêu đề */}
          <Reveal delay={150} className="items-center gap-2">
            <Text className="text-[30px] text-center text-[#1B181C] font-momo">
              Tạo tài khoản mới
            </Text>
            <Text className="text-sm leading-5 text-center text-[#8A8A8A] font-jakarta px-4">
              Đăng ký để bắt đầu hành trình tìm kiếm ngôi nhà mơ ước.
            </Text>
          </Reveal>

          {/* Form */}
          <Reveal delay={300} className="gap-3">
            <FormField
              label="Email"
              icon={Mail}
              value={email}
              onChangeText={setEmail}
              error={emailError}
              placeholder="Nhập địa chỉ email của bạn"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />
            <FormField
              label="Mật khẩu"
              icon={Lock}
              value={password}
              onChangeText={setPassword}
              error={passwordError}
              placeholder="Tối thiểu 6 ký tự"
              secureTextEntry={!showPass}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              right={
                <EyeToggle
                  visible={showPass}
                  onToggle={() => setShowPass(prev => !prev)}
                />
              }
            />
            <FormField
              label="Xác nhận mật khẩu"
              icon={ShieldCheck}
              value={confirm}
              onChangeText={setConfirm}
              error={confirmError}
              placeholder="Nhập lại mật khẩu"
              secureTextEntry={!showConfirm}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={handleRegister}
              right={
                <View className="flex-row items-center gap-3">
                  {confirmMatched ? (
                    <Animated.View entering={FadeIn.duration(200)}>
                      <CircleCheck size={18} color={COLORS.success} />
                    </Animated.View>
                  ) : null}
                  <EyeToggle
                    visible={showConfirm}
                    onToggle={() => setShowConfirm(prev => !prev)}
                  />
                </View>
              }
            />
          </Reveal>

          {/* Nút đăng ký */}
          <Reveal delay={450}>
            <PrimaryButton title="Đăng ký" onPress={handleRegister} />
          </Reveal>

          <Reveal delay={550} className="flex-row items-center gap-3">
            <View className="flex-1 h-px bg-gray-300" />
            <Text className="text-sm text-gray-400 font-jakarta">
              hoặc đăng ký với
            </Text>
            <View className="flex-1 h-px bg-gray-300" />
          </Reveal>

          {/* Mạng xã hội: 2 nút cạnh nhau để form 3 ô vẫn vừa 1 màn hình */}
          <Reveal delay={650} className="flex-row gap-3">
            <View className="flex-1">
              <SocialButton icon={<GoogleIcon />} label="Google" />
            </View>
            <View className="flex-1">
              <SocialButton icon={<FacebookIcon />} label="Facebook" />
            </View>
          </Reveal>

          {/* Chuyển sang đăng nhập */}
          <Animated.View entering={FadeInUp.delay(800).duration(600)}>
            <View className="flex-row justify-center">
              <Text className="text-sm text-[#8A8A8A] font-jakarta">
                Bạn đã có tài khoản?{' '}
              </Text>
              <Pressable
                hitSlop={8}
                onPress={() => navigation.navigate('Login')}
              >
                <Text className="text-sm text-[#1B181C] underline font-jakarta-semibold">
                  Đăng nhập
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default RegisterScreen;
