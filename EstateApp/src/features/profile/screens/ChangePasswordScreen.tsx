import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MailCheck } from 'lucide-react-native';
import FormField from '../../../shared/components/FormField';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import { COLORS } from '../../../shared/theme/colors';
import { formErrorOf, getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { authApi } from '../../auth/api/auth.api';
import FormAlert from '../../auth/components/FormAlert';
import PasswordField from '../../auth/components/PasswordField';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { endSession } from '../../auth/utils/session';
import {
  extractResetToken,
  validateConfirm,
  validatePassword,
} from '../../auth/utils/validation';
import { appAlert } from '../../../shared/components/AppDialog';

type Errors = { token?: string; password?: string; confirm?: string };

const ChangePasswordScreen = () => {
  const email = useAuthStore(s => s.user?.email ?? '');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [link, setLink] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const sendLink = async () => {
    setSending(true);
    setFormError(null);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (e) {
      setFormError(getErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const save = async () => {
    const token = extractResetToken(link);
    const next: Errors = {
      token: token ? undefined : 'Vui lòng dán link hoặc mã trong email',
      password: validatePassword(password),
      confirm: validateConfirm(password, confirm),
    };
    setErrors(next);
    setFormError(null);
    if (next.token || next.password || next.confirm) return;

    setSaving(true);
    try {
      await authApi.resetPassword(token, password);
      appAlert('Đã đổi mật khẩu', 'Vì lý do an toàn, bạn cần đăng nhập lại bằng mật khẩu mới.', [
        { text: 'Đăng nhập lại', onPress: () => endSession() },
      ]);
    } catch (e) {
      const { fields, message } = formErrorOf(e, { token: 'token', newPassword: 'password' });
      setErrors(prev => ({ ...prev, ...fields }));
      setFormError(message);
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
      <ScreenHeader title="Đổi mật khẩu" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 px-5 pt-2 pb-10"
      >
        <FormAlert message={formError} />

        <View className="gap-3 p-4 border rounded-3xl bg-card border-border">
          <View className="flex-row items-center gap-3">
            <View className="items-center justify-center w-10 h-10 rounded-full bg-secondary">
              <MailCheck size={18} color={COLORS.foreground} />
            </View>
            <View className="flex-1">
              <Text className="text-xs text-muted-foreground font-jakarta">Email tài khoản</Text>
              <Text numberOfLines={1} className="text-base text-foreground font-jakarta-semibold">
                {email}
              </Text>
            </View>
          </View>
          <Text className="text-sm leading-6 text-muted-foreground font-jakarta">
            {sent
              ? 'Đã gửi link đổi mật khẩu. Mở email, sao chép link (hoặc mã) rồi dán vào ô bên dưới.'
              : 'Để bảo mật, mật khẩu được đổi qua email: bấm gửi, rồi dán link nhận được vào đây.'}
          </Text>
          <PrimaryButton
            title={sent ? 'Gửi lại link' : 'Gửi link đổi mật khẩu'}
            variant={sent ? 'light' : 'dark'}
            loading={sending}
            onPress={sendLink}
          />
        </View>

        {sent ? (
          <View className="gap-4">
            <FormField
              label="Link hoặc mã trong email"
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
              onSubmitEditing={save}
            />
            <PrimaryButton title="Đổi mật khẩu" loading={saving} onPress={save} />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

export default ChangePasswordScreen;
