import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import { COLORS } from '../../../shared/theme/colors';
import Card from '../../../shared/components/Card';
import PolicyRow from '../component/PolicyRow';
import Attribute from '../component/Attribute';
import { ShieldQuestionMark } from 'lucide-react-native';
import MediaHeader from '../../../shared/components/MediaHeader';
import { useRoute } from '@react-navigation/native';
import { ClientRoute } from '../../../navigation/types';
import { useAsync } from '../../../shared/hooks/useAsync';
import { listingsApi } from '../../listings/api/listings.api';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import ListingImage from '../../listings/components/ListingImage';
import { formatVnd } from '../../listings/utils/listingLabels';

const DepositConfirmationScreen = () => {
  const { propertyId } = useRoute<ClientRoute<'DepositConfirmation'>>().params;
  const { data: listing, loading, error, reload } = useAsync(() => listingsApi.detail(propertyId), [propertyId]);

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
        <View>
          <Attribute label='Giá thuê / tháng' value={formatVnd(listing.priceVnd)} />
          <Attribute label='Tỷ lệ cọc' value={`${depositPercent}%`} />
          <Attribute label='Phí giao dịch' value='0đ' />
        </View>
        <View style={styles.divider} />
        <View style = {{marginTop: 10}}>
          <Attribute label='Tiền cọc cần trả' value={formatVnd(depositVnd)} labelStyle={styles.totalLabel} valueStyle={styles.totalValue} />
        </View>
      </Card>
      <Card title='Chính sách đặt cọc'>
        <PolicyRow label='10 phút' description='Phòng được giữ cho bạn 10 phút để hoàn tất thanh toán. Quá hạn thì tự hủy' />
        <PolicyRow label='48 giờ' description='Trong 48 giờ sau khi cọc bạn có thể yêu cầu hoàn 70% cọc' />
        <PolicyRow label='3 ngày' description='Sau 3 ngày hoặc khi bạn nhận phòng tiền được giải ngân cho chủ trọ' />
      </Card>
</ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 16 },
  divider: { height: 1, backgroundColor: COLORS.soft, marginVertical: 8 },
  cover: { width: 80, height: 80, borderRadius: 16 },
  address: { fontSize: 14, color: COLORS.mutedForeground },
  totalLabel: { fontWeight: 'bold', fontSize: 20, color: COLORS.foreground },
  totalValue: { fontWeight: 'bold', fontSize: 20 },
});

export default DepositConfirmationScreen;