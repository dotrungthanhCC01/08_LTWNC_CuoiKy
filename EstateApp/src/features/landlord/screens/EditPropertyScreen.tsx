import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Trash2 } from 'lucide-react-native';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import StatusBadge from '../../../shared/components/StatusBadge';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { LandlordNavProp, LandlordRoute } from '../../../navigation/types';
import { myListingsApi, uploadImages } from '../api/myListings.api';
import { LocalImage } from '../components/ImageGrid';
import ListingForm from '../components/ListingForm';
import { useMyListingStore } from '../store/useMyListingStore';
import {
  APPROVAL_META,
  diffForUpdate,
  formOf,
  ListingFormState,
  validateForm,
  willResubmit,
} from '../utils/listingForm';

// Sửa tin: PATCH /listings/:id chỉ gửi trường đổi + tải ảnh mới; ẩn / hiện tin; xóa tin.
// Tin đã duyệt mà sửa tiêu đề, mô tả, loại, địa chỉ, vị trí hoặc thêm ảnh → về Chờ duyệt (hỏi trước khi lưu).
const EditPropertyScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const { id } = useRoute<LandlordRoute<'EditProperty'>>().params;
  const insets = useSafeAreaInsets();
  const listing = useMyListingStore(s => s.listings.find(l => l.id === id));
  const { loaded, loading, error } = useMyListingStore();
  const { load, upsert, drop } = useMyListingStore.getState();
  const [form, setForm] = useState<ListingFormState | null>(null);
  const [locals, setLocals] = useState<LocalImage[]>([]);
  const [errors, setErrors] = useState<ReturnType<typeof validateForm>>({});
  const [step, setStep] = useState<string | null>(null);

  useEffect(() => {
    if (!loaded) load();
  }, [loaded, load]);
  // Điền form 1 lần khi có tin (không ghi đè lúc người dùng đang sửa)
  useEffect(() => {
    if (listing && !form) setForm(formOf(listing));
  }, [listing, form]);

  const patch = useMemo(
    () => (listing && form ? diffForUpdate(listing, form) : {}),
    [listing, form],
  );
  const dirty = Object.keys(patch).length > 0 || locals.length > 0;

  if (!listing || !form) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <ScreenHeader title="Sửa tin" />
        {loading || !loaded ? (
          <LoadingView />
        ) : (
          <ErrorView
            message={error ?? 'Không tìm thấy tin này.'}
            onRetry={load}
          />
        )}
      </SafeAreaView>
    );
  }

  const approval = APPROVAL_META[listing.approvalStatus];
  const busyStatus =
    listing.status === 'HELD' || listing.status === 'DEPOSITED';
  const canToggleHide =
    listing.status === 'AVAILABLE' || listing.status === 'HIDDEN';

  const change = (p: Partial<ListingFormState>) => {
    setForm(f => (f ? { ...f, ...p } : f));
    setErrors(e => {
      const next = { ...e };
      Object.keys(p).forEach(k => delete next[k as keyof typeof next]);
      if ('lng' in p) delete next.lat;
      return next;
    });
  };

  const save = async () => {
    const e = validateForm(form, listing.images.length + locals.length, false);
    setErrors(e);
    if (Object.keys(e).length) {
      Alert.alert('Chưa hợp lệ', Object.values(e)[0]);
      return;
    }
    setStep('Đang lưu…');
    try {
      if (Object.keys(patch).length)
        upsert(await myListingsApi.update(id, patch));
      const failed = locals.length
        ? await uploadImages(id, locals, done =>
            setStep(`Đang tải ảnh ${done}/${locals.length}…`),
          )
        : 0;
      if (locals.length) await load();
      setLocals([]);
      Alert.alert(
        'Đã lưu',
        failed
          ? `${failed} ảnh chưa tải lên được, thử thêm lại.`
          : 'Tin đã được cập nhật.',
      );
      navigation.goBack();
    } catch (err) {
      Alert.alert('Chưa lưu được', getErrorMessage(err));
    } finally {
      setStep(null);
    }
  };

  const confirmSave = () => {
    if (
      willResubmit(listing, patch, locals.length > 0) &&
      listing.approvalStatus === 'APPROVED'
    ) {
      Alert.alert(
        'Tin sẽ về Chờ duyệt',
        'Bạn sửa nội dung hiển thị (tiêu đề, mô tả, địa chỉ, vị trí hoặc ảnh). Tin tạm ẩn khỏi tìm kiếm cho tới khi admin duyệt lại.',
        [
          { text: 'Huỷ', style: 'cancel' },
          { text: 'Vẫn lưu', onPress: save },
        ],
      );
    } else {
      save();
    }
  };

  const toggleHide = async (hide: boolean) => {
    try {
      upsert(await (hide ? myListingsApi.hide(id) : myListingsApi.unhide(id)));
    } catch (err) {
      Alert.alert(
        hide ? 'Chưa ẩn được tin' : 'Chưa hiện lại được tin',
        getErrorMessage(err),
      );
    }
  };

  const remove = () =>
    Alert.alert(
      'Xóa tin này?',
      'Tin bị xóa sẽ không hiện với người thuê nữa.',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              await myListingsApi.remove(id);
              drop(id);
              navigation.navigate('LandlordTabs', { screen: 'PropertiesTab' });
            } catch (err) {
              Alert.alert('Chưa xóa được', getErrorMessage(err));
            }
          },
        },
      ],
    );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader
        title="Sửa tin"
        right={<StatusBadge label={approval.label} tone={approval.tone} />}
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
          {listing.approvalStatus === 'APPROVED' ? (
            <Text className="mx-1 mb-3 text-xs leading-5 text-muted-foreground font-jakarta">
              Các mục có chữ{' '}
              <Text className="text-amber-700 font-jakarta-medium">
                Duyệt lại
              </Text>{' '}
              khi sửa sẽ đưa tin về Chờ duyệt.
            </Text>
          ) : listing.approvalStatus === 'REJECTED' ? (
            <View className="p-4 mb-3 rounded-2xl bg-rose-50">
              <Text className="text-sm text-rose-700 font-jakarta-semibold">
                Lý do từ chối
              </Text>
              <Text className="mt-1 text-sm leading-5 text-rose-700 font-jakarta">
                {listing.rejectReason ?? 'Admin không ghi lý do.'} Sửa xong lưu
                lại để gửi duyệt lại.
              </Text>
            </View>
          ) : null}

          <ListingForm
            form={form}
            onChange={change}
            errors={errors}
            listing={listing}
            locals={locals}
            onLocalsChange={setLocals}
          />

          {/* Ẩn / xóa tin */}
          <View
            className="px-5 py-1 mt-3 bg-card rounded-[28px]"
            style={styles.card}
          >
            <View className="flex-row items-center justify-between py-4">
              <View className="flex-1 pr-3">
                <Text className="text-[15px] text-foreground font-jakarta-medium">
                  Ẩn tin
                </Text>
                <Text className="text-xs text-muted-foreground font-jakarta">
                  {canToggleHide
                    ? 'Tạm không hiện ở tìm kiếm'
                    : 'Tin đang có người giữ chỗ / đặt cọc / thuê'}
                </Text>
              </View>
              <Switch
                value={listing.status === 'HIDDEN'}
                disabled={!canToggleHide}
                onValueChange={toggleHide}
                trackColor={{ true: COLORS.foreground, false: COLORS.border }}
                thumbColor={COLORS.card}
              />
            </View>
            <Pressable
              onPress={remove}
              disabled={busyStatus}
              className={`flex-row items-center gap-2 py-4 border-t border-border ${
                busyStatus ? 'opacity-40' : ''
              }`}
            >
              <Trash2 size={18} color={COLORS.destructive} />
              <Text className="text-[15px] text-destructive font-jakarta-medium">
                Xóa tin
              </Text>
            </Pressable>
          </View>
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
          <PrimaryButton
            title="Lưu thay đổi"
            disabled={!dirty}
            loading={!!step}
            onPress={confirmSave}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
});

export default EditPropertyScreen;
