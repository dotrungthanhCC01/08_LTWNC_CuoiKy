import React, { useRef, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import Card from '../../../shared/components/Card';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { useAsync } from '../../../shared/hooks/useAsync';
import { formatVndFull } from '../../../shared/utils/formatPrice';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { newIdempotencyKey } from '../../../shared/utils/newIdempotencyKey';
import { ClientRoute } from '../../../navigation/types';
import { depositsApi } from '../api/deposits.api';
import Attribute from '../component/Attribute';
import { Deposit } from '../types/deposits.types';
import { DEPOSIT_STATUS_LABEL } from '../utils/depositStatus';
import { formatDateTime } from '../utils/formatDateTime';

// Người thuê được hoàn 70% tiền cọc (giống BE refundAmountVnd)
const refundShare = (amountVnd: number) => Math.floor((amountVnd * 70) / 100);

// Câu giải thích ngắn theo trạng thái đơn; không có gì cần nói thì null
const noteFor = (d: Deposit) => {
  if (d.status === 'PAID')
    return `Tiền cọc đang giữ ở ví trung gian. Nhận phòng xong, bấm "Đã nhận phòng". Nếu không, tiền tự chuyển cho chủ trọ lúc ${formatDateTime(d.autoReleaseAt)}.`;
  if (d.status === 'REFUND_REQUESTED') return 'Yêu cầu hoàn 70% tiền cọc đang chờ quản trị viên xử lý.';
  if (d.moveOutRequestedAt && !d.movedOutAt) return 'Đã gửi yêu cầu trả phòng, đang chờ chủ trọ xác nhận.';
  return null;
};

const TransactionDetailScreen = () => {
  const { id } = useRoute<ClientRoute<'TransactionDetail'>>().params;
  const { data: deposit, setData, loading, refreshing, error, reload, refresh } = useAsync(() => depositsApi.detail(id), [id]);
  const [busy, setBusy] = useState(false);
  // Yêu cầu hoàn bắt buộc Idempotency-Key: giữ 1 khóa suốt màn để bấm lại sau lỗi mạng không gửi trùng
  const refundKey = useRef(newIdempotencyKey());

  // Hỏi lại người dùng → gọi API → BE trả lại đơn mới → cập nhật màn hình
  const runAction = (title: string, message: string, confirmText: string, call: () => Promise<Deposit>) => {
    Alert.alert(title, message, [
      { text: 'Không', style: 'cancel' },
      {
        text: confirmText,
        onPress: async () => {
          setBusy(true);
          try {
            setData(await call());
          } catch (e) {
            Alert.alert('Không thực hiện được', getErrorMessage(e));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  // Nút ở đáy chỉ hiện theo allowedActions BE tính sẵn (BE đã kiểm luật 48 giờ, trạng thái, chủ đơn)
  const can = (action: Deposit['allowedActions'][number]) => !!deposit?.allowedActions.includes(action);

  const status = deposit ? DEPOSIT_STATUS_LABEL[deposit.status] : null;
  const note = deposit ? noteFor(deposit) : null;
  const hasActions = can('CONFIRM_MOVE_IN') || can('REQUEST_REFUND') || can('REQUEST_MOVE_OUT') || can('CANCEL_MOVE_OUT');

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScreenHeader title="Chi tiết giao dịch" />
      {loading ? (
        <LoadingView />
      ) : !deposit || !status ? (
        <ErrorView message={error ?? undefined} onRetry={reload} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.foreground} />}
        >
          {/* Đầu màn: icon + số tiền + tên phòng + nhãn trạng thái */}
          <Card>
            <View style={styles.hero}>
              <View style={[styles.iconCircle, { backgroundColor: status.bg }]}>
                <status.icon size={32} color={status.color} />
              </View>
              <Text style={styles.amount}>{formatVndFull(deposit.amountVnd)}</Text>
              <Text style={styles.title} numberOfLines={2}>{deposit.listingTitle}</Text>
              <View style={[styles.badge, { backgroundColor: status.bg }]}>
                <Text style={[styles.badgeText, { color: status.color }]}>{status.label}</Text>
              </View>
            </View>
          </Card>

          {/* Các mốc thời gian: chỉ hiện mốc đơn đã đi tới (BE để null khi chưa tới) */}
          <Card title="Thông tin đơn">
            <Attribute compact label="Mã đơn" value={deposit.id.slice(0, 8).toUpperCase()} />
            <Attribute compact label="Đặt cọc lúc" value={formatDateTime(deposit.createdAt)} />
            {deposit.paidAt && <Attribute compact label="Thanh toán lúc" value={formatDateTime(deposit.paidAt)} />}
            {deposit.status === 'PAID' && <Attribute compact label="Hạn yêu cầu hoàn" value={formatDateTime(deposit.refundDeadlineAt)} />}
            {deposit.releasedAt && <Attribute compact label="Nhận phòng lúc" value={formatDateTime(deposit.releasedAt)} />}
            {deposit.refundedAt && <Attribute compact label="Hoàn cọc lúc" value={formatDateTime(deposit.refundedAt)} />}
            {deposit.moveOutRequestedAt && <Attribute compact label="Yêu cầu trả phòng" value={formatDateTime(deposit.moveOutRequestedAt)} />}
            {deposit.movedOutAt && <Attribute compact label="Trả phòng lúc" value={formatDateTime(deposit.movedOutAt)} />}
          </Card>

          {note && (
            <View style={styles.note}>
              <Text style={styles.noteText}>{note}</Text>
            </View>
          )}
        </ScrollView>
      )}

      {/* Style nút đặt ở View bên trong: NativeWind bọc Pressable nên style dạng hàm bị bỏ qua */}
      {deposit && hasActions && (
        <View style={styles.footer}>
          {can('CONFIRM_MOVE_IN') && (
            <Pressable
              disabled={busy}
              onPress={() =>
                runAction('Xác nhận đã nhận phòng?', 'Tiền cọc sẽ được chuyển cho chủ trọ và không yêu cầu hoàn được nữa.', 'Đã nhận phòng', () =>
                  depositsApi.confirmMoveIn(deposit.id),
                )
              }
            >
              {({ pressed }) => (
                <View style={[styles.primaryButton, (pressed || busy) && styles.pressed]}>
                  <Text style={styles.primaryText}>Đã nhận phòng</Text>
                </View>
              )}
            </Pressable>
          )}
          {can('REQUEST_MOVE_OUT') && (
            <Pressable
              disabled={busy}
              onPress={() =>
                runAction('Yêu cầu trả phòng?', 'Chủ trọ sẽ kiểm tra phòng rồi xác nhận bạn đã trả phòng.', 'Gửi yêu cầu', () =>
                  depositsApi.requestMoveOut(deposit.id),
                )
              }
            >
              {({ pressed }) => (
                <View style={[styles.primaryButton, (pressed || busy) && styles.pressed]}>
                  <Text style={styles.primaryText}>Yêu cầu trả phòng</Text>
                </View>
              )}
            </Pressable>
          )}
          {can('REQUEST_REFUND') && (
            <Pressable
              disabled={busy}
              onPress={() =>
                runAction(
                  'Yêu cầu hoàn cọc?',
                  `Bạn sẽ được hoàn ${formatVndFull(refundShare(deposit.amountVnd))} (70% tiền cọc) sau khi quản trị viên xử lý. Phòng sẽ không còn giữ cho bạn.`,
                  'Yêu cầu hoàn',
                  () => depositsApi.requestRefund(deposit.id, refundKey.current),
                )
              }
            >
              {({ pressed }) => (
                <View style={[styles.textButton, (pressed || busy) && styles.pressed]}>
                  <Text style={styles.dangerText}>Yêu cầu hoàn 70% cọc</Text>
                </View>
              )}
            </Pressable>
          )}
          {can('CANCEL_MOVE_OUT') && (
            <Pressable
              disabled={busy}
              onPress={() =>
                runAction('Hủy yêu cầu trả phòng?', 'Bạn vẫn tiếp tục thuê phòng này.', 'Hủy yêu cầu', () => depositsApi.cancelMoveOut(deposit.id))
              }
            >
              {({ pressed }) => (
                <View style={[styles.textButton, (pressed || busy) && styles.pressed]}>
                  <Text style={styles.dangerText}>Hủy yêu cầu trả phòng</Text>
                </View>
              )}
            </Pressable>
          )}
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 16 },
  hero: { alignItems: 'center', gap: 6, paddingVertical: 12 },
  iconCircle: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  amount: { fontFamily: 'PlusJakartaSans-Bold', fontSize: 28, color: COLORS.foreground },
  title: { fontFamily: 'PlusJakartaSans-Medium', fontSize: 15, color: COLORS.mutedForeground, textAlign: 'center' },
  badge: { marginTop: 4, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontFamily: 'PlusJakartaSans-SemiBold', fontSize: 13 },
  note: { padding: 14, borderRadius: 16, backgroundColor: COLORS.secondary },
  noteText: { fontFamily: 'PlusJakartaSans-Regular', fontSize: 13, lineHeight: 19, color: COLORS.mutedForeground },
  footer: { paddingHorizontal: 20, paddingVertical: 12, gap: 4, borderTopWidth: 1, borderTopColor: COLORS.soft, backgroundColor: COLORS.background },
  primaryButton: { alignItems: 'center', paddingVertical: 14, borderRadius: 999, backgroundColor: COLORS.foreground },
  primaryText: { fontFamily: 'PlusJakartaSans-SemiBold', fontSize: 15, color: COLORS.card },
  textButton: { alignItems: 'center', paddingVertical: 12 },
  dangerText: { fontFamily: 'PlusJakartaSans-SemiBold', fontSize: 15, color: COLORS.destructive },
  pressed: { opacity: 0.6 },
});

export default TransactionDetailScreen;
