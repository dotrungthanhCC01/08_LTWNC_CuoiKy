import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import { COLORS } from '../../../shared/theme/colors';
import Card from '../../../shared/components/Card';
import PolicyRow from '../component/PolicyRow';
import { ShieldCheck } from 'lucide-react-native';
import Money from '../../../shared/components/Money';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import MediaHeader from '../../../shared/components/MediaHeader';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ClientNavProp, ClientRoute } from '../../../navigation/types';
import { useAsync } from '../../../shared/hooks/useAsync';
import { listingsApi } from '../../listings/api/listings.api';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import ListingImage from '../../listings/components/ListingImage';
import { formatVndFull } from '../../../shared/utils/formatPrice';
import { depositsApi } from '../api/deposits.api';
import { ApiError, newIdempotencyKey } from '../../../shared/api/apiClient';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { appAlert } from '../../../shared/components/AppDialog';

const DepositConfirmationScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const { propertyId } = useRoute<ClientRoute<'DepositConfirmation'>>().params;
  const { data: listing, loading, error, reload } = useAsync(() => listingsApi.detail(propertyId), [propertyId]);
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKey = useRef(newIdempotencyKey());

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      const deposit = await depositsApi.create({ listingId: propertyId }, idempotencyKey.current);
      navigation.replace('PaymentQR', { depositId: deposit.depositId });
    } catch (e) {
      const message = e instanceof ApiError && e.code === 'UPSTREAM_UNAVAILABLE' ? 'Cổng thanh toán payOS chưa tạo được link thanh toán. Vui lòng thử lại sau.' : getErrorMessage(e);
      appAlert('Không thể đặt cọc', message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !listing) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <ScreenHeader title="Xác nhận đặt cọc" />
        {loading ? <LoadingView /> : <ErrorView message={error ?? undefined} onRetry={reload} />}
      </SafeAreaView>
    );
  }

  const cover = [...listing.images].sort((a, b) => a.sortOrder - b.sortOrder)[0]?.url ?? null;
  const depositVnd = listing.depositAmountVnd ?? 0;
  const depositPercent = listing.priceVnd > 0 ? Math.round((depositVnd / listing.priceVnd) * 100) : 0;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScreenHeader title="Xác nhận đặt cọc" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Card>
          <View style={styles.media}>
            <MediaHeader title={listing.title} media={<ListingImage uri={cover} style={styles.cover} iconSize={24} />}>
              <Text className="text-sm text-muted-foreground font-jakarta" numberOfLines={1}>
                {listing.district}, {listing.city}
              </Text>
            </MediaHeader>
          </View>
        </Card>

        <View className="flex-row items-center gap-3 p-4 rounded-3xl bg-secondary">
          <View className="items-center justify-center w-10 h-10 rounded-full bg-card">
            <ShieldCheck size={20} color={COLORS.foreground} />
          </View>
          <Text className="flex-1 text-sm leading-5 text-muted-foreground font-jakarta">
            <Text className="text-foreground font-jakarta-semibold">Tiền cọc giữ qua ví trung gian. </Text>
            Chủ trọ chỉ nhận sau khi bạn xác nhận nhận phòng.
          </Text>
        </View>

        <Card title="Chi tiết thanh toán">
          <PriceRow label="Giá thuê / tháng" value={formatVndFull(listing.priceVnd)} />
          <PriceRow label="Tỷ lệ cọc" value={`${depositPercent}%`} />
          <PriceRow label="Phí giao dịch" value="0 đ" />
          <View className="flex-row items-center justify-between pt-4 pb-3 mt-2 border-t border-border">
            <Text className="text-base text-foreground font-jakarta-bold">Tiền cọc cần trả</Text>
            <Money value={depositVnd} className="text-2xl text-foreground" />
          </View>
        </Card>

        <Card title="Chính sách đặt cọc">
          <PolicyRow label="10 phút" description="Phòng được giữ cho bạn 10 phút để hoàn tất thanh toán. Quá hạn thì tự hủy." />
          <PolicyRow divider label="48 giờ" description="Trong 48 giờ sau khi cọc, bạn có thể yêu cầu hoàn 70% tiền cọc." />
          <PolicyRow divider label="3 ngày" description="Sau 3 ngày hoặc khi bạn nhận phòng, tiền được giải ngân cho chủ trọ." />
        </Card>
      </ScrollView>

      <View className="px-5 pt-3 pb-3">
        <PrimaryButton
          title="Xác nhận đặt cọc"
          loading={submitting}
          onPress={handleConfirm}
        />
      </View>
    </SafeAreaView>
  );
};

const PriceRow = ({ label, value }: { label: string; value: string }) => (
  <View className="flex-row items-center justify-between py-2">
    <Text className="text-sm text-muted-foreground font-jakarta">{label}</Text>
    <Text className="text-sm text-foreground font-jakarta-semibold">{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 16 },
  media: { paddingBottom: 12 },
  cover: { width: 80, height: 80, borderRadius: 16 },
});

export default DepositConfirmationScreen;
