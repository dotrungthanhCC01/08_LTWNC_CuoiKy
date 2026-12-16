import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Mail, Phone, UserRound } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import FormAlert from '../../auth/components/FormAlert';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { PHONE_RE, validateFullName } from '../../auth/utils/validation';
import ProfileCard from '../components/ProfileCard';
import InfoRow from '../components/InfoRow';
import { profileApi } from '../api/profile.api';

type Errors = { fullName?: string; phone?: string };

// Sửa hồ sơ: PATCH /users/me (họ tên, số điện thoại). Email không đổi được.
// Dùng chung 2 role — Hoàng – Module 2
const EditProfileScreen = () => {
  const navigation = useNavigation();
  const user = useAuthStore(state => state.user);
  const setUser = useAuthStore(state => state.setUser);

  // Form điền sẵn thông tin hiện tại
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const trimmedPhone = phone.trim();
    const next: Errors = {
      fullName: validateFullName(fullName),
      phone:
        trimmedPhone && !PHONE_RE.test(trimmedPhone)
          ? 'Số điện thoại gồm 10 số, bắt đầu bằng 0'
          : undefined,
    };
    setErrors(next);
    setFormError(null);
    if (Object.values(next).some(Boolean)) return;

    setSaving(true);
    try {
      const updated = await profileApi.updateMe({
        fullName: fullName.trim(),
        // Xoá trắng ô số điện thoại → gửi null để BE xoá số
        phone: trimmedPhone || null,
      });
      // Cập nhật store → màn Profile tự hiện thông tin mới
      setUser(updated);
      Alert.alert('Đã lưu', 'Thông tin cá nhân đã được cập nhật.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      // SĐT đã có người dùng... → BE trả sẵn câu tiếng Việt
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    // Màn không nằm trong tab → để SafeAreaView tự tránh tai thỏ (trên) và vạch vuốt Home (dưới)
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScreenHeader title="Chỉnh sửa hồ sơ" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <FormAlert message={formError} />

          {/* ── Họ tên, SĐT: sửa được | Email: chỉ xem ── */}
          <View style={styles.section}>
            <ProfileCard title="Thông tin cá nhân">
              <InfoRow
                label="Họ và tên"
                icon={UserRound}
                value={fullName}
                onChangeText={setFullName}
                error={errors.fullName}
                inputProps={{
                  placeholder: 'Nguyễn Văn A',
                  autoComplete: 'name',
                  maxLength: 200,
                }}
              />
              <InfoRow
                label="Số điện thoại"
                icon={Phone}
                value={phone}
                onChangeText={setPhone}
                error={errors.phone}
                inputProps={{
                  placeholder: 'Không bắt buộc',
                  keyboardType: 'phone-pad',
                  autoComplete: 'tel',
                  maxLength: 10,
                  onSubmitEditing: handleSave,
                }}
              />
              <InfoRow label="Email" value={user?.email} icon={Mail} last />
            </ProfileCard>
            <Text style={styles.note}>
              Email dùng để đăng nhập nên không thể thay đổi.
            </Text>
          </View>

          <PrimaryButton
            title="Lưu thay đổi"
            onPress={handleSave}
            loading={saving}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 24,
  },
  section: {
    gap: 12,
  },
  note: {
    marginLeft: 4,
    fontSize: 12,
    color: COLORS.mutedForeground,
    fontFamily: 'PlusJakartaSans-Regular',
  },
});

export default EditProfileScreen;
