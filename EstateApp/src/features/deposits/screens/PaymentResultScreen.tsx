import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CircleCheck, CircleX, TimerOff } from 'lucide-react-native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import Card from '../../../shared/components/Card';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { useAsync } from '../../../shared/hooks/useAsync';
import { formatVndFull } from '../../../shared/utils/formatPrice';
import { ClientNavProp, ClientRoute } from '../../../navigation/types';
import { depositsApi } from '../api/deposits.api';
import Attribute from '../component/Attribute';
import { DepositStatus } from '../types/deposits.types';
import { formatDateTime } from '../utils/formatDateTime';

// Nội dung đầu màn theo trạng thái đơn. Màn QR chỉ chuyển sang đây khi đơn đã thôi PENDING_PAYMENT
const RESULT: Partial<Record<DepositStatus, { icon: typeof CircleCheck; color: string; bg: string; title: string; message: string }>> = {
  PAID: {
    icon: CircleCheck,
    color: COLORS.success,
    bg: '#DCFCE7',
    title: 'Đặt cọc thành công',
    message: 'Tiền cọc đang được giữ ở ví trung gian. Chủ trọ chỉ nhận tiền sau khi bạn nhận phòng.',
  },
  EXPIRED: {
    icon: TimerOff,
    color: COLORS.muted,
    bg: COLORS.secondary,
    title: 'Hết thời gian giữ chỗ',
    message: 'Chưa nhận được thanh toán trong 10 phút nên phòng đã được mở lại. Bạn chưa bị trừ tiền.',
  },
  CANCELLED: {
    icon: CircleX,
    color: COLORS.destructive,
    bg: '#FEE2E2',
    title: 'Đã hủy giao dịch',
    message: 'Phòng đã được mở lại cho người khác đặt. Bạn chưa bị trừ tiền.',
  },
};

// Sau khi cọc xong: giống bước "Hoàn tất" bên web (DepositDialog → PaidStep)
const NEXT_STEPS = [
  'Chủ trọ nhận thông báo và liên hệ bạn để bàn giao phòng.',
  'Nhận phòng xong, bấm "Đã nhận phòng" trong chi tiết đơn.',
  'Đổi ý trước khi nhận phòng? Yêu cầu hoàn 70% trong vòng 48 giờ.',
];

const PaymentResultScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const { depositId } = useRoute<ClientRoute<'PaymentResult'>>().params;
  // Đơn đã ở trạng thái cuối của bước thanh toán → chỉ cần tải 1 lần, không hỏi lại
  const { data: deposit, loading, error, reload } = useAsync(() => depositsApi.detail(depositId), [depositId]);

  // Về tab Trang chủ, bỏ hết các màn đặt cọc khỏi ngăn xếp.
  // Back cứng Android không cần chặn: màn QR / xác nhận đã bị replace nên back chỉ về màn chi tiết tin
  const goHome = () => navigation.popTo('ClientTabs', { screen: 'HomeTab' });

  // Chỉ có nội dung cho PAID / EXPIRED / CANCELLED; trạng thái khác (gần như không xảy ra) → hiện lỗi
  const result = deposit ? RESULT[deposit.status] : undefined;
  const paid = deposit?.status === 'PAID';
  // Hết hạn / đã hủy: cho đặt cọc lại ngay phòng đó
  const canRetry = deposit?.status === 'EXPIRED' || deposit?.status === 'CANCELLED';

  // Một khung chung: header + nút "Về trang chủ" luôn có, phần giữa đổi theo đang tải / lỗi / có dữ liệu
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScreenHeader title="Kết quả thanh toán" showBack={false} />
      {loading ? (
        <LoadingView />
      ) : !deposit || !result ? (
        <ErrorView message={error ?? (deposit ? 'Không hiển thị được kết quả cho đơn này.' : undefined)} onRetry={reload} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Card>
            <View style={styles.hero}>
              <View style={[styles.iconCircle, { backgroundColor: result.bg }]}>
                <result.icon size={40} color={result.color} />
              </View>
              <Text style={styles.title}>{result.title}</Text>
              <Text style={styles.message}>{result.message}</Text>
            </View>
          </Card>

          <Card>
            <Attribute compact label="Phòng" value={deposit.listingTitle} />
            <Attribute compact label="Tiền cọc" value={formatVndFull(deposit.amountVnd)} />
            {paid && <Attribute compact label="Thanh toán lúc" value={formatDateTime(deposit.paidAt)} />}
            {paid && <Attribute compact label="Hạn yêu cầu hoàn" value={formatDateTime(deposit.refundDeadlineAt)} />}
            <Attribute compact label="Mã đơn" value={deposit.id.slice(0, 8).toUpperCase()} />
          </Card>

          {paid && (
            <Card title="Bước tiếp theo">
              {NEXT_STEPS.map((text, i) => (
                <View key={text} style={styles.step}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>{i + 1}</Text>
                  </View>
                  <Text style={styles.stepText}>{text}</Text>
                </View>
              ))}
            </Card>
          )}
        </ScrollView>
      )}

      {/* Style nút đặt ở View bên trong: NativeWind bọc Pressable nên style dạng hàm bị bỏ qua */}
      <View style={styles.footer}>
        {!deposit ? null : canRetry ? (
          <Pressable onPress={() => navigation.replace('DepositConfirmation', { propertyId: deposit.listingId })}>
            {({ pressed }) => (
              <View style={[styles.primaryButton, pressed && styles.pressed]}>
                <Text style={styles.primaryText}>Đặt cọc lại</Text>
              </View>
            )}
          </Pressable>
        ) : (
          <Pressable onPress={() => navigation.replace('TransactionDetail', { id: deposit.id })}>
            {({ pressed }) => (
              <View style={[styles.primaryButton, pressed && styles.pressed]}>
                <Text style={styles.primaryText}>Xem đơn của tôi</Text>
              </View>
            )}
          </Pressable>
        )}
        <Pressable onPress={goHome}>
          {({ pressed }) => (
            <View style={[styles.secondaryButton, pressed && styles.pressed]}>
              <Text style={styles.secondaryText}>Về trang chủ</Text>
            </View>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 16 },
  hero: { alignItems: 'center', gap: 8, paddingVertical: 12 },
  iconCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  title: { fontSize: 20, fontWeight: 'bold', color: COLORS.foreground, textAlign: 'center' },
  message: { fontSize: 14, lineHeight: 20, color: COLORS.mutedForeground, textAlign: 'center' },
  step: { flexDirection: 'row', gap: 12, paddingVertical: 6 },
  stepNumber: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.foreground },
  stepNumberText: { fontSize: 12, fontWeight: 'bold', color: COLORS.card },
  stepText: { flex: 1, fontSize: 14, lineHeight: 20, color: COLORS.foreground },
  footer: { paddingHorizontal: 20, paddingVertical: 12, gap: 4, borderTopWidth: 1, borderTopColor: COLORS.soft, backgroundColor: COLORS.background },
  primaryButton: { alignItems: 'center', paddingVertical: 14, borderRadius: 999, backgroundColor: COLORS.foreground },
  primaryText: { fontSize: 15, fontWeight: '600', color: COLORS.card },
  secondaryButton: { alignItems: 'center', paddingVertical: 12 },
  secondaryText: { fontSize: 15, fontWeight: '600', color: COLORS.foreground },
  pressed: { opacity: 0.6 },
});

export default PaymentResultScreen;
