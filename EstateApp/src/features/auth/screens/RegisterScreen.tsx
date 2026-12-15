import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import FormField from '../../../shared/components/FormField';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import Reveal from '../../../shared/components/Reveal';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { AuthNavProp } from '../../../navigation/types';
import AuthLayout from '../components/AuthLayout';
import AuthFooterLink from '../components/AuthFooterLink';
import FormAlert from '../components/FormAlert';
import PasswordField from '../components/PasswordField';
import RoleToggle from '../components/RoleToggle';
import { authApi } from '../api/auth.api';
import { UserRole } from '../types/auth.types';
import {
  PHONE_RE,
  validateConfirm,
  validateEmail,
  validateFullName,
  validatePassword,
} from '../utils/validation';

type Field = 'fullName' | 'email' | 'phone' | 'password' | 'confirm';
type Errors = Partial<Record<Field, string>>;

// Đăng ký: POST /auth/register → BE gửi OTP về email → sang màn VerifyOtp
const RegisterScreen = () => {
  const navigation = useNavigation<AuthNavProp>();
  const [role, setRole] = useState<UserRole>('TENANT');
  const [form, setForm] = useState<Record<Field, string>>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const update = (field: Field) => (text: string) =>
    setForm(prev => ({ ...prev, [field]: text }));

  const handleRegister = async () => {
    const phone = form.phone.trim();
    const next: Errors = {
      fullName: validateFullName(form.fullName),
      email: validateEmail(form.email),
      phone:
        phone && !PHONE_RE.test(phone)
          ? 'Số điện thoại gồm 10 số, bắt đầu bằng 0'
          : undefined,
      password: validatePassword(form.password),
      confirm: validateConfirm(form.password, form.confirm),
    };
    setErrors(next);
    setFormError(null);
    if (Object.values(next).some(Boolean)) return;

    setLoading(true);
    try {
      await authApi.register({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        role,
        phone: phone || undefined,
      });
      navigation.navigate('VerifyOtp', { email: form.email.trim() });
    } catch (error) {
      // Email/SĐT đã dùng... → BE trả sẵn câu tiếng Việt
      setFormError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Tạo tài khoản"
      subtitle="Đăng ký để lưu tin yêu thích, đặt lịch xem nhà và đặt cọc trực tuyến."
      footer={
        <AuthFooterLink
          text="Đã có tài khoản?"
          action="Đăng nhập"
          onPress={() => navigation.navigate('Login')}
        />
      }
    >
      <Reveal delay={150} className="gap-4">
        <FormAlert message={formError} />
        <RoleToggle value={role} onChange={setRole} />
        <FormField
          label="Họ và tên"
          placeholder="Nguyễn Văn A"
          value={form.fullName}
          onChangeText={update('fullName')}
          autoComplete="name"
          error={errors.fullName}
        />
        <FormField
          label="Email"
          placeholder="ban@email.com"
          value={form.email}
          onChangeText={update('email')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
        />
        <FormField
          label="Số điện thoại (không bắt buộc)"
          placeholder="0901234567"
          value={form.phone}
          onChangeText={update('phone')}
          keyboardType="phone-pad"
          autoComplete="tel"
          maxLength={10}
          error={errors.phone}
        />
        <PasswordField
          label="Mật khẩu"
          value={form.password}
          onChangeText={update('password')}
          autoComplete="new-password"
          error={errors.password}
        />
        <PasswordField
          label="Nhập lại mật khẩu"
          value={form.confirm}
          onChangeText={update('confirm')}
          autoComplete="new-password"
          error={errors.confirm}
          onSubmitEditing={handleRegister}
        />
      </Reveal>

      <Reveal delay={250} className="mt-6">
        <PrimaryButton
          title="Đăng ký"
          onPress={handleRegister}
          loading={loading}
        />
      </Reveal>
    </AuthLayout>
  );
};

export default RegisterScreen;
