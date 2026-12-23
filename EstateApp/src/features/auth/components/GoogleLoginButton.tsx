import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Building2, KeyRound, X } from 'lucide-react-native';
import SocialButton from '../../../shared/components/SocialButton';
import { GoogleIcon } from '../../../shared/components/icons/BrandIcons';
import { ApiError } from '../../../shared/api/apiClient';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { authApi } from '../api/auth.api';
import { AUTH_ERROR, UserRole } from '../types/auth.types';
import { getGoogleIdToken } from '../utils/googleSignIn';
import { startSession } from '../utils/session';
import { appAlert } from '../../../shared/components/AppDialog';

const ROLE_CHOICES: { value: UserRole; label: string; desc: string; Icon: typeof KeyRound }[] = [
  { value: 'TENANT', label: 'Người thuê', desc: 'Tìm và thuê phòng', Icon: KeyRound },
  { value: 'LANDLORD', label: 'Chủ trọ', desc: 'Đăng tin cho thuê', Icon: Building2 },
];

interface GoogleLoginButtonProps {
  role?: UserRole;
}

const GoogleLoginButton = ({ role }: GoogleLoginButtonProps) => {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [pendingToken, setPendingToken] = useState<string | null>(null);

  const closeRoleSheet = () => {
    if (!busy) setPendingToken(null);
  };

  const submit = async (idToken: string, chosen?: UserRole) => {
    setBusy(true);
    try {
      const tokens = await authApi.google(idToken, chosen);
      setPendingToken(null);
      await startSession(tokens);
    } catch (e) {
      setBusy(false);
      if (e instanceof ApiError && e.code === AUTH_ERROR.ROLE_REQUIRED) {
        setPendingToken(idToken);
        return;
      }
      setPendingToken(null);
      appAlert('Đăng nhập Google thất bại', getErrorMessage(e));
    }
  };

  const handlePress = async () => {
    setBusy(true);
    try {
      const idToken = await getGoogleIdToken();
      if (!idToken) {
        setBusy(false);
        return;
      }
      await submit(idToken, role);
    } catch (e) {
      setBusy(false);
      appAlert('Đăng nhập Google thất bại', getErrorMessage(e));
    }
  };

  return (
    <>
      <SocialButton icon={<GoogleIcon />} label="Tiếp tục với Google" loading={busy} onPress={handlePress} />

      <Modal
        visible={!!pendingToken}
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={closeRoleSheet}
      >
        <View className="justify-end flex-1 bg-black/40">
          <Pressable className="flex-1" onPress={closeRoleSheet} />
          <View style={{ paddingBottom: insets.bottom + 16 }} className="gap-4 px-6 pt-5 bg-background rounded-t-[32px]">
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <Text className="text-xl text-foreground font-jakarta-bold">Lần đầu đăng nhập bằng Google</Text>
                <Text className="mt-1 text-sm text-muted-foreground font-jakarta">
                  Chọn loại tài khoản bạn muốn tạo.
                </Text>
              </View>
              <Pressable
                onPress={closeRoleSheet}
                hitSlop={8}
                className="items-center justify-center rounded-full w-9 h-9 bg-card"
              >
                <X size={18} color={COLORS.foreground} />
              </Pressable>
            </View>

            <View className="flex-row gap-3">
              {ROLE_CHOICES.map(({ value, label, desc, Icon }) => (
                <Pressable
                  key={value}
                  disabled={busy}
                  onPress={() => pendingToken && submit(pendingToken, value)}
                  className={`flex-1 gap-2 p-4 border rounded-3xl bg-card border-border active:border-foreground ${
                    busy ? 'opacity-60' : ''
                  }`}
                >
                  <View className="items-center justify-center w-10 h-10 rounded-full bg-secondary">
                    <Icon size={18} color={COLORS.foreground} />
                  </View>
                  <Text className="text-base text-foreground font-jakarta-semibold">{label}</Text>
                  <Text className="text-xs text-muted-foreground font-jakarta">{desc}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default GoogleLoginButton;
