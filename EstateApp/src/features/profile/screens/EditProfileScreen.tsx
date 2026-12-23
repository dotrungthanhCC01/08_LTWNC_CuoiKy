import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Mail, Phone, UserRound } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { formErrorOf } from '../../../shared/utils/getErrorMessage';
import FormAlert from '../../auth/components/FormAlert';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { PHONE_RE, validateFullName } from '../../auth/utils/validation';
import InfoRow from '../components/InfoRow';
import { profileApi } from '../api/profile.api';
import Card from '../../../shared/components/Card';
import { appAlert } from '../../../shared/components/AppDialog';

type Errors = { fullName?: string; phone?: string };

const EditProfileScreen = () => {
  const navigation = useNavigation();
  const user = useAuthStore(state => state.user);
  const setUser = useAuthStore(state => state.setUser);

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
        phone: trimmedPhone || null,
      });
      setUser(updated);
      appAlert('Đã lưu', 'Thông tin cá nhân đã được cập nhật.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      const { fields, message } = formErrorOf(error, { fullName: 'fullName', phone: 'phone' });
      setErrors(prev => ({ ...prev, ...fields }));
      setFormError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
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

          <View style={styles.section}>
            <Card title="Thông tin cá nhân">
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
            </Card>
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
