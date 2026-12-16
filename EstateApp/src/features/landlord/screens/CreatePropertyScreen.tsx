import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { LandlordNavProp } from '../../../navigation/types';
import { COLORS } from '../../../shared/theme/colors';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { myListingsApi, uploadImages } from '../api/myListings.api';
import { LocalImage } from '../components/ImageGrid';
import ListingForm from '../components/ListingForm';
import { useMyListingStore } from '../store/useMyListingStore';
import {
  emptyForm,
  ListingFormState,
  toInput,
  validateForm,
} from '../utils/listingForm';

// Đăng tin (nút "+" giữa thanh tab): POST /listings → tải từng ảnh (upload-url → PUT S3 → xác nhận).
// Tin mới ở trạng thái Chờ duyệt, chưa hiện ở tìm kiếm cho tới khi admin duyệt.
const CreatePropertyScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const insets = useSafeAreaInsets();
  const { upsert, load } = useMyListingStore.getState();
  const phone = useAuthStore(s => s.user?.phone);
  const [form, setForm] = useState<ListingFormState>(emptyForm);
  const [locals, setLocals] = useState<LocalImage[]>([]);
  const [errors, setErrors] = useState<ReturnType<typeof validateForm>>({});
  const [step, setStep] = useState<string | null>(null);

  const change = (patch: Partial<ListingFormState>) => {
    setForm(f => ({ ...f, ...patch }));
    // Sửa ô nào thì bỏ lỗi của ô đó
    setErrors(e => {
      const next = { ...e };
      Object.keys(patch).forEach(k => delete next[k as keyof typeof next]);
      if ('lng' in patch) delete next.lat;
      return next;
    });
  };

  const submit = async () => {
    const e = validateForm(form, locals.length, true);
    setErrors(e);
    if (Object.keys(e).length) {
      Alert.alert('Chưa đủ thông tin', Object.values(e)[0]);
      return;
    }
    try {
      setStep('Đang tạo tin…');
      const created = await myListingsApi.create(toInput(form));
      upsert(created);
      const failed = await uploadImages(created.id, locals, done =>
        setStep(`Đang tải ảnh ${done}/${locals.length}…`),
      );
      await load(); // lấy lại tin kèm ảnh vừa tải
      Alert.alert(
        'Đã gửi tin',
        failed
          ? `Tin đang chờ admin duyệt. ${failed} ảnh chưa tải lên được, bạn thêm lại ở màn Sửa tin.`
          : 'Tin đang chờ admin duyệt. Duyệt xong tin sẽ hiện cho người thuê.',
      );
      navigation.replace('PropertyManagementDetail', { id: created.id });
    } catch (err) {
      Alert.alert('Chưa đăng được tin', getErrorMessage(err));
    } finally {
      setStep(null);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader
        title="Đăng tin"
        subtitle="Tin mới cần admin duyệt trước khi hiện"
      />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          {/* BE bắt buộc hồ sơ có SĐT trước khi đăng tin (để người thuê liên hệ) → báo trước, khỏi điền xong mới lỗi */}
          {!phone ? (
            <Pressable
              onPress={() => navigation.navigate('EditProfile')}
              className="flex-row items-center gap-3 p-4 mb-3 rounded-2xl bg-amber-50 active:opacity-80"
            >
              <View className="flex-1">
                <Text className="text-sm text-amber-700 font-jakarta-semibold">
                  Cần số điện thoại trong hồ sơ
                </Text>
                <Text className="mt-0.5 text-xs leading-5 text-amber-700 font-jakarta">
                  Người thuê liên hệ bạn qua số này. Bấm để cập nhật hồ sơ rồi quay lại đăng tin.
                </Text>
              </View>
              <ChevronRight size={18} color={COLORS.warning} />
            </Pressable>
          ) : null}
          <ListingForm
            form={form}
            onChange={change}
            errors={errors}
            locals={locals}
            onLocalsChange={setLocals}
          />
        </ScrollView>
        <View
          className="gap-2 px-5 pt-3"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          {step ? (
            <Text className="text-xs text-center text-muted-foreground font-jakarta">
              {step}
            </Text>
          ) : null}
          <PrimaryButton title="Đăng tin" loading={!!step} onPress={submit} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
});

export default CreatePropertyScreen;
