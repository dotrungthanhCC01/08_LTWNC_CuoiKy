import React, { useRef, useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import { COLORS } from '../../../shared/theme/colors';
import Card from '../../../shared/components/Card';
import PolicyRow from '../component/PolicyRow';
import Attribute from '../component/Attribute';
import { ShieldQuestionMark } from 'lucide-react-native';
import MediaHeader from '../../../shared/components/MediaHeader';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ClientNavProp, ClientRoute } from '../../../navigation/types';
import { useAsync } from '../../../shared/hooks/useAsync';
import { listingsApi } from '../../listings/api/listings.api';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import ListingImage from '../../listings/components/ListingImage';
import { formatVndFull } from '../../../shared/utils/formatPrice';
import { depositsApi } from '../api/deposits.api';
import { ApiError } from '../../../shared/api/apiClient';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { newIdempotencyKey } from '../../../shared/utils/newIdempotencyKey';

const DepositConfirmationScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const { propertyId } = useRoute<ClientRoute<'DepositConfirmation'>>().params;
  const { data: listing, loading, error, reload } = useAsync(() => listingsApi.detail(propertyId), [propertyId]);
  const [submitting, setSubmitting] = useState(false);
  // Giữ nguyên 1 khóa suốt màn: bấm lại sau lỗi mạng thì BE trả lại đúng đơn cũ, không tạo đơn trùng
  const idempotencyKey = useRef(newIdempotencyKey());

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      const deposit = await depositsApi.create({ listingId: propertyId }, idempotencyKey.current);
      // replace: bấm back ở màn QR không quay lại màn này để tạo thêm đơn
      navigation.replace('PaymentQR', { depositId: deposit.depositId });
    } catch (e) {
      // BE đã gửi câu báo tiếng Việt; riêng lỗi payOS câu của BE quá chung chung nên thay bằng câu rõ hơn
      const message = e instanceof ApiError && e.code === 'UPSTREAM_UNAVAILABLE' ? 'Cổng thanh toán payOS chưa tạo được link thanh toán. Vui lòng thử lại sau.' : getErrorMessage(e);
      Alert.alert('Không thể đặt cọc', message);
    } finally {
      setSubmitting(false);
    }
  };

  // Đang tải / lỗi: vẫn giữ header để người dùng có nút quay lại
  if (loading || !listing) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <ScreenHeader title="Xác nhận đặt cọc" />
        {loading ? <LoadingView /> : <ErrorView message={error ?? undefined} onRetry={reload} />}
      </SafeAreaView>
    );
  }

  // Ảnh bìa = ảnh có sortOrder nhỏ nhất; không có ảnh → null (ListingImage tự hiện khung xám)
  const cover = [...listing.images].sort((a, b) => a.sortOrder - b.sortOrder)[0]?.url ?? null;
  // Tiền cọc chỉ để hiển thị: khi tạo đơn BE tự lấy số tiền từ tin đăng
  const depositVnd = listing.depositAmountVnd ?? 0;
  const depositPercent = listing.priceVnd > 0 ? Math.round((depositVnd / listing.priceVnd) * 100) : 0;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>  
        <ScreenHeader title="Xác nhận đặt cọc" />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <Card>
        <MediaHeader title={listing.title} media={<ListingImage uri={cover} style={styles.cover} iconSize={24} />}>
        <Text style={styles.address} numberOfLines={1}>{listing.district}, {listing.city}</Text>
        </MediaHeader>
      </Card>
      <Card>
        <PolicyRow icon={<ShieldQuestionMark size={24} color={COLORS.muted} />} title="Tiền cọc giữ qua ví trung gian" description="Chủ trọ chỉ nhận sau khi bạn xác nhận nhận phòng" />
      </Card>
      <Card>
        <Attribute label='Giá thuê / tháng' value={formatVndFull(listing.priceVnd)} />
        <Attribute label='Tỷ lệ cọc' value={`${depositPercent}%`} />
        <Attribute label='Phí giao dịch' value='0 đ' />
        <View style={styles.divider} />
        <View style={styles.total}>
          <Attribute label='Tiền cọc cần trả' value={formatVndFull(depositVnd)} labelStyle={styles.totalLabel} valueStyle={styles.totalValue} />
        </View>
      </Card>
      <Card title='Chính sách đặt cọc'>
        <PolicyRow label='10 phút' description='Phòng được giữ cho bạn 10 phút để hoàn tất thanh toán. Quá hạn thì tự hủy' />
        <PolicyRow label='48 giờ' description='Trong 48 giờ sau khi cọc bạn có thể yêu cầu hoàn 70% cọc' />
        <PolicyRow label='3 ngày' description='Sau 3 ngày hoặc khi bạn nhận phòng tiền được giải ngân cho chủ trọ' />
      </Card>
</ScrollView>
      {/* Nút nằm ngoài ScrollView nên luôn ghim ở đáy màn hình */}
      <View style={styles.footer}>
        {/* disabled khi đang gửi: bấm 2 lần nhanh không tạo 2 đơn */}
        <Button title={submitting ? 'Đang giữ chỗ...' : 'Xác nhận đặt cọc'} onPress={handleConfirm} disabled={submitting} color={COLORS.foreground}/>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 16 },
  divider: { height: 1, backgroundColor: COLORS.soft, marginVertical: 8 },
  cover: { width: 80, height: 80, borderRadius: 16 },
  address: { fontSize: 14, color: COLORS.mutedForeground },
  total: { marginTop: 10 },
  totalLabel: { fontWeight: 'bold', fontSize: 20, color: COLORS.foreground },
  totalValue: { fontWeight: 'bold', fontSize: 20 },
  footer: { paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: COLORS.soft, backgroundColor: COLORS.background },
});

export default DepositConfirmationScreen;