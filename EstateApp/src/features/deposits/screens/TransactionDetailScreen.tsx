import React, { useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import ReloadButton from '../../../shared/components/ReloadButton';
import Card from '../../../shared/components/Card';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { useAsync } from '../../../shared/hooks/useAsync';
import { formatVndFull } from '../../../shared/utils/formatPrice';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { newIdempotencyKey } from '../../../shared/api/apiClient';
import { ClientNavProp, ClientRoute } from '../../../navigation/types';
import { depositsApi } from '../api/deposits.api';
import Attribute from '../component/Attribute';
import RefundCard from '../component/RefundCard';
import { Deposit } from '../types/deposits.types';
import { depositStatusOf, isOverduePending, latestRefundOf, OVERDUE_NOTE } from '../utils/depositStatus';
import { formatDateTime } from '../utils/formatDateTime';
import BankAccountSheet from '../../wallet/components/BankAccountSheet';
import { useWalletStore } from '../../wallet/store/useWalletStore';
import { appAlert } from '../../../shared/components/AppDialog';

const refundShare = (amountVnd: number) => Math.floor((amountVnd * 70) / 100);

const noteFor = (d: Deposit) => {
  if (isOverduePending(d)) return OVERDUE_NOTE;
  if (d.status === 'PAID')
    return `Tiền cọc đang giữ ở ví trung gian. Nhận phòng xong, bấm "Đã nhận phòng". Nếu không, tiền tự chuyển cho chủ trọ lúc ${formatDateTime(d.autoReleaseAt)}.`;
  if (d.status === 'REFUND_REQUESTED') return 'Yêu cầu hoàn 70% tiền cọc đang chờ quản trị viên xử lý.';
  if (d.moveOutRequestedAt && !d.movedOutAt) return 'Đã gửi yêu cầu trả phòng, đang chờ chủ trọ xác nhận.';
  return null;
};

const TransactionDetailScreen = () => {
  const { id } = useRoute<ClientRoute<'TransactionDetail'>>().params;
  const navigation = useNavigation<ClientNavProp>();
  const { data: deposit, setData, loading, refreshing, error, reload, refresh } = useAsync(() => depositsApi.detail(id), [id]);
  const refunds = useAsync(() => depositsApi.myRefunds().catch(() => []), [id]);
  const refund = latestRefundOf(refunds.data, id);
  const [busy, setBusy] = useState(false);
  const refundKey = useRef(newIdempotencyKey());
  const bank = useWalletStore(s => s.bank);
  const [bankOpen, setBankOpen] = useState(false);
  useEffect(() => {
    if (bank === undefined) useWalletStore.getState().loadBank();
  }, [bank]);

  const runAction = (title: string, message: string, confirmText: string, call: () => Promise<Deposit>) => {
    appAlert(title, message, [
      { text: 'Không', style: 'cancel' },
      {
        text: confirmText,
        onPress: async () => {
          setBusy(true);
          try {
            setData(await call());
          } catch (e) {
            appAlert('Không thực hiện được', getErrorMessage(e));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const can = (action: Deposit['allowedActions'][number]) => !!deposit?.allowedActions.includes(action);

  const status = deposit ? depositStatusOf(deposit, refund) : null;
  const note = deposit ? noteFor(deposit) : null;
  const rented = can('REQUEST_MOVE_OUT') || can('CANCEL_MOVE_OUT');
  const hasActions = can('CONFIRM_MOVE_IN') || can('REQUEST_REFUND') || rented;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScreenHeader
        title="Chi tiết giao dịch"
        right={
          <ReloadButton
            onPress={() => {
              refresh();
              refunds.refresh();
            }}
            loading={refreshing}
          />
        }
      />
      {loading ? (
        <LoadingView />
      ) : !deposit || !status ? (
        <ErrorView message={error ?? undefined} onRetry={reload} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                refresh();
                refunds.refresh();
              }}
              tintColor={COLORS.foreground}
            />
          }
        >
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

          {refund ? <RefundCard refund={refund} onChanged={refunds.refresh} /> : null}

          {note && (
            <View style={styles.note}>
              <Text style={styles.noteText}>{note}</Text>
            </View>
          )}
        </ScrollView>
      )}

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
          {can('REQUEST_REFUND') && (
            <Pressable
              disabled={busy}
              onPress={() =>
                bank === null
                  ? appAlert(
                      'Chưa có tài khoản nhận tiền',
                      'Khai báo tài khoản ngân hàng để quản trị viên chuyển 70% tiền cọc cho bạn.',
                      [
                        { text: 'Để sau', style: 'cancel' },
                        { text: 'Khai báo ngay', onPress: () => setBankOpen(true) },
                      ],
                    )
                  : runAction(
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
          {rented && (
            <Pressable onPress={() => navigation.navigate('MyRentals')}>
              {({ pressed }) => (
                <View style={[styles.textButton, pressed && styles.pressed]}>
                  <Text style={styles.linkText}>Trả phòng ở mục Quản lý BĐS ›</Text>
                </View>
              )}
            </Pressable>
          )}
        </View>
      )}
      {bankOpen ? <BankAccountSheet visible onClose={() => setBankOpen(false)} /> : null}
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
  linkText: { fontFamily: 'PlusJakartaSans-SemiBold', fontSize: 15, color: COLORS.foreground },
  dangerText: { fontFamily: 'PlusJakartaSans-SemiBold', fontSize: 15, color: COLORS.destructive },
  pressed: { opacity: 0.6 },
});

export default TransactionDetailScreen;
