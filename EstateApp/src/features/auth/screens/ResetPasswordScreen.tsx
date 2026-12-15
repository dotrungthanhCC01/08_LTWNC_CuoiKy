import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import FormField from '../../../shared/components/FormField';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import Reveal from '../../../shared/components/Reveal';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { AuthNavProp } from '../../../navigation/types';
import AuthLayout from '../components/AuthLayout';
import FormAlert from '../components/FormAlert';
import PasswordField from '../components/PasswordField';
import { authApi } from '../api/auth.api';
import { validateConfirm, validatePassword } from '../utils/validation';

// Email BE gửi chứa link dạng https://.../reset-password?token=XXXX
// → cho dán cả link hoặc chỉ mã, tự tách lấy token
const extractToken = (input: string) => {
  const value = input.trim();
  const match = value.match(/[?&]token=([^&\s#]+)/);
  return match ? decodeURIComponent(match[1]) : value;
};

type Errors = { token?: string; password?: string; confirm?: string };

// Đặt lại mật khẩu: POST /auth/reset-password { token, newPassword }
const ResetPasswordScreen = () => {
  const navigation = useNavigation<AuthNavProp>();
  const [link, setLink] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    const token = extractToken(link);
    const next: Errors = {
      token: token ? undefined : 'Vui lòng dán link hoặc mã trong email',
      password: validatePassword(password),
      confirm: validateConfirm(password, confirm),
    };
    setErrors(next);
    setFormError(null);
    if (next.token || next.password || next.confirm) return;

    setLoading(true);
    try {
      await authApi.resetPassword(token, password);
      Alert.alert('Thành công', 'Mật khẩu đã được đổi. Hãy đăng nhập lại.');
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
    } catch (e) {
      setFormError(getErrorMessage(e));
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Đặt mật khẩu mới"
      subtitle="Dán link trong email đặt lại mật khẩu, rồi nhập mật khẩu mới."
    >
      <Reveal delay={150} className="gap-4">
        <FormAlert message={formError} />
        <FormField
          label="Link hoặc mã đặt lại"
          placeholder="https://...reset-password?token=..."
          value={link}
          onChangeText={setLink}
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.token}
        />
        <PasswordField
          label="Mật khẩu mới"
          value={password}
          onChangeText={setPassword}
          autoComplete="new-password"
          error={errors.password}
        />
        <PasswordField
          label="Nhập lại mật khẩu mới"
          value={confirm}
          onChangeText={setConfirm}
          autoComplete="new-password"
          error={errors.confirm}
          onSubmitEditing={handleReset}
        />
      </Reveal>
      <Reveal delay={250} className="mt-6">
        <PrimaryButton
          title="Đổi mật khẩu"
          onPress={handleReset}
          loading={loading}
        />
      </Reveal>
    </AuthLayout>
  );
};

export default ResetPasswordScreen;
