import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import FormField from '../../../shared/components/FormField';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { ApiError } from '../../../shared/api/apiClient';
import { formErrorOf } from '../../../shared/utils/getErrorMessage';
import { AuthNavProp } from '../../../navigation/types';
import AuthLayout from '../components/AuthLayout';
import AuthFooterLink from '../components/AuthFooterLink';
import FormAlert from '../components/FormAlert';
import GoogleLoginButton from '../components/GoogleLoginButton';
import OrDivider from '../components/OrDivider';
import PasswordField from '../components/PasswordField';
import { authApi } from '../api/auth.api';
import { AUTH_ERROR } from '../types/auth.types';
import { startSession } from '../utils/session';
import { validateEmail } from '../utils/validation';

type Errors = { email?: string; password?: string };

const LoginScreen = () => {
  const navigation = useNavigation<AuthNavProp>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const next: Errors = {
      email: validateEmail(email),
      password: password ? undefined : 'Vui lòng nhập mật khẩu',
    };
    setErrors(next);
    setFormError(null);
    if (next.email || next.password) return;

    setLoading(true);
    try {
      const tokens = await authApi.login(email, password);
      await startSession(tokens);
    } catch (error) {
      setLoading(false);
      if (
        error instanceof ApiError &&
        error.code === AUTH_ERROR.EMAIL_NOT_VERIFIED
      ) {
        navigation.navigate('VerifyOtp', { email: email.trim(), resend: true });
        return;
      }
      const { fields, message } = formErrorOf(error, { email: 'email', password: 'password' });
      setErrors(prev => ({ ...prev, ...fields }));
      setFormError(message);
    }
  };

  return (
    <AuthLayout
      title="Chào mừng trở lại"
      subtitle="Đăng nhập để tiếp tục tìm và quản lý ngôi nhà của bạn."
      onBack={() =>
        navigation.canGoBack()
          ? navigation.goBack()
          : navigation.navigate('Onboarding')
      }
      footer={
        <AuthFooterLink
          text="Chưa có tài khoản?"
          action="Đăng ký"
          onPress={() => navigation.navigate('Register')}
        />
      }
    >
      <View className="animate-fade-up gap-4">
        <FormAlert message={formError} />
        <FormField
          label="Email"
          placeholder="ban@email.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
        />
        <PasswordField
          label="Mật khẩu"
          value={password}
          onChangeText={setPassword}
          autoComplete="password"
          error={errors.password}
          onSubmitEditing={handleLogin}
        />
        <Pressable
          onPress={() => navigation.navigate('ForgotPassword')}
          hitSlop={8}
          className="self-end"
        >
          <Text className="text-sm underline text-foreground font-jakarta-medium">
            Quên mật khẩu?
          </Text>
        </Pressable>
      </View>

      <View className="animate-fade-up mt-6">
        <PrimaryButton title="Đăng nhập" onPress={handleLogin} loading={loading} />
        <OrDivider />
        <View className="gap-3">
          <GoogleLoginButton />
        </View>
      </View>
    </AuthLayout>
  );
};

export default LoginScreen;
