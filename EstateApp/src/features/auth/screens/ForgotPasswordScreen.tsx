import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { MailCheck } from 'lucide-react-native';
import FormField from '../../../shared/components/FormField';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import Reveal from '../../../shared/components/Reveal';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { AuthNavProp } from '../../../navigation/types';
import AuthLayout from '../components/AuthLayout';
import AuthFooterLink from '../components/AuthFooterLink';
import FormAlert from '../components/FormAlert';
import { authApi } from '../api/auth.api';
import { validateEmail } from '../utils/validation';

// Quên mật khẩu: POST /auth/forgot-password → BE gửi email có link đặt lại (hạn 15 phút)
const ForgotPasswordScreen = () => {
  const navigation = useNavigation<AuthNavProp>();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSend = async () => {
    const emailError = validateEmail(email);
    setError(emailError);
    setFormError(null);
    if (emailError) return;

    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (e) {
      setFormError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const footer = (
    <AuthFooterLink
      text="Nhớ ra mật khẩu?"
      action="Đăng nhập"
      onPress={() => navigation.navigate('Login')}
    />
  );

  // Đã gửi: BE luôn trả 202 (không cho biết email có tồn tại) → câu báo trung tính
  if (sent) {
    return (
      <AuthLayout
        title="Kiểm tra email"
        subtitle={`Nếu ${email.trim()} có tài khoản, bạn sẽ nhận được link đặt lại mật khẩu trong vài phút.`}
        footer={footer}
      >
        <Animated.View entering={ZoomIn.springify().damping(14)}>
          <View className="items-center self-center justify-center w-20 h-20 mb-6 rounded-full bg-secondary">
            <MailCheck size={34} color={COLORS.foreground} />
          </View>
        </Animated.View>
        <Reveal delay={150} className="gap-3">
          <Text className="text-sm leading-5 text-center text-muted-foreground font-jakarta">
            Mở email, sao chép link (hoặc mã trong link) rồi dán vào bước tiếp theo.
            Link có hiệu lực 15 phút.
          </Text>
          <PrimaryButton
            title="Tôi đã có link"
            className="mt-4"
            onPress={() =>
              navigation.navigate('ResetPassword', { email: email.trim() })
            }
          />
          <PrimaryButton
            title="Gửi lại email"
            variant="light"
            loading={loading}
            onPress={handleSend}
          />
        </Reveal>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Quên mật khẩu"
      subtitle="Nhập email đã đăng ký, chúng tôi sẽ gửi link để bạn đặt mật khẩu mới."
      footer={footer}
    >
      <Reveal delay={150} className="gap-4">
        <FormAlert message={formError} />
        <FormField
          label="Email"
          placeholder="ban@email.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={error}
          onSubmitEditing={handleSend}
        />
      </Reveal>
      <Reveal delay={250} className="mt-6">
        <PrimaryButton
          title="Gửi link đặt lại"
          onPress={handleSend}
          loading={loading}
        />
      </Reveal>
    </AuthLayout>
  );
};

export default ForgotPasswordScreen;
