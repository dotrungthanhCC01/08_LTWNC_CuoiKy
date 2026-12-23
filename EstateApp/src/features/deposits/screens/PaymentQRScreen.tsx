import React, { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import QRCode from 'react-native-qrcode-svg';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import Card from '../../../shared/components/Card';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { useAsync } from '../../../shared/hooks/useAsync';
import { useCountdown } from '../../../shared/hooks/useCountdown';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { formatVndFull } from '../../../shared/utils/formatPrice';
import { ClientNavProp, ClientRoute } from '../../../navigation/types';
import { Clock, Smartphone } from 'lucide-react-native';
import { depositsApi } from '../api/deposits.api';
import Attribute from '../component/Attribute';
import ResultModal from '../../../shared/components/ResultModal';
import { groupDigits, parseVietQr } from '../utils/vietQr';
import { isOverduePending } from '../utils/depositStatus';
import { appAlert } from '../../../shared/components/AppDialog';

const POLL_MS = 3000;

const PaymentQRScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const { depositId } = useRoute<ClientRoute<'PaymentQR'>>().params;
  const { data: deposit, setData, loading, error, reload } = useAsync(() => depositsApi.detail(depositId), [depositId]);
  const [cancelling, setCancelling] = useState(false);
  const left = useCountdown(deposit?.expiresAt);
  const pending = deposit?.status === 'PENDING_PAYMENT';

  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(async () => {
      try {
        setData(await depositsApi.detail(depositId));
      } catch {}
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [pending, depositId, setData]);

  const paid = deposit?.status === 'PAID';
  useEffect(() => {
    if (deposit && !pending && !paid) navigation.replace('PaymentResult', { depositId });
  }, [deposit, pending, paid, navigation, depositId]);

  useEffect(() => {
    if (deposit && isOverduePending(deposit)) navigation.replace('TransactionDetail', { id: depositId });
  }, [deposit, navigation, depositId]);

  const openPayOS = () => {
    if (!deposit?.checkoutUrl) return;
    Linking.openURL(deposit.checkoutUrl).catch(() => appAlert('Không mở được trang thanh toán', 'Vui lòng quét mã QR bằng app ngân hàng.'));
  };

  const cancelHold = () => {
    appAlert('Hủy giao dịch?', 'Phòng sẽ được mở lại cho người khác đặt ngay.', [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Hủy giao dịch',
        style: 'destructive',
        onPress: async () => {
          setCancelling(true);
          try {
            setData(await depositsApi.cancel(depositId));
          } catch (e) {
            appAlert('Không thể hủy giao dịch', getErrorMessage(e));
          } finally {
            setCancelling(false);
          }
        },
      },
    ]);
  };

  if (loading || !deposit) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <ScreenHeader title="Thanh toán tiền cọc" />
        {loading ? <LoadingView /> : <ErrorView message={error ?? undefined} onRetry={reload} />}
      </SafeAreaView>
    );
  }

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const urgent = left <= 60;
  const bank = parseVietQr(deposit.qrCode);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScreenHeader title="Thanh toán tiền cọc" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Card>
          <View style={styles.timerRow}>
            <View style={[styles.timerPill, urgent && styles.timerPillUrgent]}>
              <Clock size={14} color={urgent ? COLORS.destructive : COLORS.foreground} />
              <Text style={[styles.timerText, urgent && styles.urgent]}>{mm}:{ss}</Text>
            </View>
          </View>

          <Text style={styles.amountLabel}>Số tiền cần chuyển</Text>
          <Text style={styles.amount}>{formatVndFull(deposit.amountVnd)}</Text>

          <View style={styles.qrBox}>
            {deposit.qrCode ? (
              <QRCode value={deposit.qrCode} size={200} backgroundColor={COLORS.card} color={COLORS.foreground} />
            ) : (
              <Text style={styles.hint}>Không có mã QR, vui lòng mở app ngân hàng để thanh toán.</Text>
            )}
          </View>
          <Text style={styles.hint}>Quét bằng app ngân hàng hoặc ví hỗ trợ VietQR</Text>

          <Pressable onPress={openPayOS} disabled={!deposit.checkoutUrl || cancelling}>
            {({ pressed }) => (
              <View style={[styles.bankButton, (pressed || !deposit.checkoutUrl) && styles.pressed]}>
                <Smartphone size={18} color={COLORS.card} />
                <Text style={styles.bankButtonText}>Mở app ngân hàng</Text>
              </View>
            )}
          </Pressable>
        </Card>

        {bank && (
          <Card>
            <Attribute compact label="Ngân hàng" value={bank.bankName} />
            <Attribute compact label="Số tài khoản" value={groupDigits(bank.accountNumber)} />
            {!!bank.transferNote && <Attribute compact label="Nội dung CK" value={bank.transferNote} />}
          </Card>
        )}

        <View style={styles.note}>
          <Text style={styles.noteText}>Nhập đúng nội dung chuyển khoản để hệ thống tự xác nhận. Không tắt màn hình này trước khi có kết quả.</Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable onPress={cancelHold} disabled={cancelling}>
          {({ pressed }) => (
            <View style={[styles.cancelButton, (pressed || cancelling) && styles.pressed]}>
              <Text style={styles.cancelText}>{cancelling ? 'Đang hủy...' : 'Hủy giao dịch'}</Text>
            </View>
          )}
        </Pressable>
      </View>

      <ResultModal
        visible={paid}
        title="Thanh toán thành công"
        message={`Đã nhận ${formatVndFull(deposit.amountVnd)} tiền cọc. Tiền được giữ ở ví trung gian, chủ trọ chỉ nhận sau khi bạn nhận phòng.`}
        primaryLabel="Xem lịch sử giao dịch"
        onPrimary={() => navigation.replace('Transactions')}
        secondaryLabel="Xem chi tiết đơn"
        onSecondary={() => navigation.replace('PaymentResult', { depositId })}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 16 },
  timerRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  timerPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: COLORS.secondary },
  timerPillUrgent: { backgroundColor: '#FEE2E2' },
  timerText: { fontSize: 13, fontWeight: '600', color: COLORS.foreground, fontVariant: ['tabular-nums'] },
  urgent: { color: COLORS.destructive },
  amountLabel: { fontSize: 13, color: COLORS.mutedForeground, textAlign: 'center' },
  amount: { fontSize: 28, fontWeight: 'bold', color: COLORS.foreground, textAlign: 'center', marginTop: 2 },
  qrBox: { alignItems: 'center', paddingVertical: 16 },
  hint: { fontSize: 12, color: COLORS.mutedForeground, textAlign: 'center' },
  bankButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, marginBottom: 12, paddingVertical: 12, borderRadius: 999, backgroundColor: COLORS.foreground },
  bankButtonText: { fontSize: 15, fontWeight: '600', color: COLORS.card },
  pressed: { opacity: 0.6 },
  note: { padding: 14, borderRadius: 16, backgroundColor: COLORS.secondary },
  noteText: { fontSize: 12, lineHeight: 18, color: COLORS.mutedForeground },
  footer: { paddingHorizontal: 20, paddingVertical: 8, borderTopWidth: 1, borderTopColor: COLORS.soft, backgroundColor: COLORS.background },
  cancelButton: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { fontSize: 15, fontWeight: '600', color: COLORS.destructive },
});

export default PaymentQRScreen;
