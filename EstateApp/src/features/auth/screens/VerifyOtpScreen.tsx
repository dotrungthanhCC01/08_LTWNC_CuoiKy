import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import Reveal from '../../../shared/components/Reveal';
import { ApiError } from '../../../shared/api/apiClient';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { AuthRoute } from '../../../navigation/types';
import AuthLayout from '../components/AuthLayout';
import FormAlert from '../components/FormAlert';
import OtpInput from '../components/OtpInput';
import { authApi } from '../api/auth.api';
import { AUTH_ERROR } from '../types/auth.types';
import { startSession } from '../utils/session';
import { OTP_RE, OTP_RESEND_COOLDOWN } from '../utils/validation';

// Nhập mã 6 số BE gửi về email. Đúng mã → BE trả token → đăng nhập luôn.
const VerifyOtpScreen = () => {
  const { email, resend } = useRoute<AuthRoute<'VerifyOtp'>>().params;
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Vừa đăng ký xong = vừa gửi mã → đếm ngược ngay
  const [cooldown, setCooldown] = useState(resend ? 0 : OTP_RESEND_COOLDOWN);
  const autoResent = useRef(false);

  // Đếm ngược thời gian được gửi lại mã
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleResend = useCallback(async () => {
    setError(null);
    setNotice(null);
    try {
      await authApi.resendOtp(email);
      setNotice('Đã gửi mã mới, kiểm tra hộp thư (cả mục Spam) nhé.');
      setCooldown(OTP_RESEND_COOLDOWN);
    } catch (e) {
      // Gửi lại quá sớm → vẫn bắt đếm ngược cho khớp BE
      if (e instanceof ApiError && e.code === AUTH_ERROR.OTP_RESEND_TOO_SOON) {
        setCooldown(OTP_RESEND_COOLDOWN);
      }
      setError(getErrorMessage(e));
    }
  }, [email]);

  // Vào từ màn Đăng nhập (tài khoản chưa xác thực) → tự gửi mã mới 1 lần
  useEffect(() => {
    if (resend && !autoResent.current) {
      autoResent.current = true;
      handleResend();
    }
  }, [resend, handleResend]);

  const handleVerify = async (code = otp) => {
    if (!OTP_RE.test(code)) {
      setError('Vui lòng nhập đủ 6 chữ số');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const tokens = await authApi.verifyOtp(email, code);
      await startSession(tokens);
    } catch (e) {
      setLoading(false);
      setOtp('');
      setError(getErrorMessage(e));
    }
  };

  const handleChange = (value: string) => {
    setOtp(value);
    setError(null);
    // Nhập/dán đủ 6 số → tự xác thực, khỏi bấm nút
    if (value.length === 6 && !loading) handleVerify(value);
  };

  return (
    <AuthLayout
      title="Xác thực email"
      subtitle={`Nhập mã gồm 6 chữ số chúng tôi vừa gửi tới\n${email}`}
    >
      <Reveal delay={150} className="gap-4">
        <OtpInput value={otp} onChange={handleChange} error={!!error} autoFocus />
        <FormAlert message={error} />
        <FormAlert message={notice} tone="success" />
      </Reveal>

      <Reveal delay={250} className="gap-6 mt-6">
        <PrimaryButton
          title="Xác nhận"
          onPress={() => handleVerify()}
          loading={loading}
        />
        <View className="flex-row justify-center">
          <Text className="text-base text-muted-foreground font-jakarta">
            Chưa nhận được mã?{' '}
          </Text>
          {cooldown > 0 ? (
            <Text className="text-base text-muted-foreground font-jakarta-semibold">
              Gửi lại sau {cooldown}s
            </Text>
          ) : (
            <Pressable onPress={handleResend} hitSlop={8}>
              <Text className="text-base underline text-foreground font-jakarta-semibold">
                Gửi lại mã
              </Text>
            </Pressable>
          )}
        </View>
      </Reveal>
    </AuthLayout>
  );
};

export default VerifyOtpScreen;
