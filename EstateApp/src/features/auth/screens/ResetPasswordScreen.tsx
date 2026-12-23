import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import FormField from '../../../shared/components/FormField';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { formErrorOf } from '../../../shared/utils/getErrorMessage';
import { AuthNavProp } from '../../../navigation/types';
import AuthLayout from '../components/AuthLayout';
import FormAlert from '../components/FormAlert';
import PasswordField from '../components/PasswordField';
import { authApi } from '../api/auth.api';
import {
  extractResetToken as extractToken,
  validateConfirm,
  validatePassword,
} from '../utils/validation';
import { appAlert } from '../../../shared/components/AppDialog';

type Errors = { token?: string; password?: string; confirm?: string };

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
      appAlert('Thành công', 'Mật khẩu đã được đổi. Hãy đăng nhập lại.');
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
    } catch (e) {
      const { fields, message } = formErrorOf(e, { token: 'token', newPassword: 'password' });
      setErrors(prev => ({ ...prev, ...fields }));
      setFormError(message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Đặt mật khẩu mới"
      subtitle="Dán link trong email đặt lại mật khẩu, rồi nhập mật khẩu mới."
    >
      <View className="animate-fade-up gap-4">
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
      </View>
      <View className="animate-fade-up mt-6">
        <PrimaryButton
          title="Đổi mật khẩu"
          onPress={handleReset}
          loading={loading}
        />
      </View>
    </AuthLayout>
  );
};

export default ResetPasswordScreen;
