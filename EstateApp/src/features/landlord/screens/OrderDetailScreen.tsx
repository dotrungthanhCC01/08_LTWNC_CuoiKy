import React, { useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ChevronRight, Phone } from 'lucide-react-native';
import Money from '../../../shared/components/Money';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import StatusBadge from '../../../shared/components/StatusBadge';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import ReloadButton from '../../../shared/components/ReloadButton';
import ReceiptViewer from '../../../shared/components/ReceiptViewer';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { useAsync } from '../../../shared/hooks/useAsync';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { LandlordNavProp, LandlordRoute } from '../../../navigation/types';
import ChatWithUserButton from '../../chat/components/ChatWithUserButton';
import { landlordApi } from '../api/landlord.api';
import { ListingThumb } from '../components/DepositRow';
import { useLandlordDepositStore } from '../store/useLandlordDepositStore';
import { Deposit } from '../types/landlord.types';
import {
  activeWithdrawalOf,
  canWithdraw,
  failedWithdrawalOf,
  dateTime,
  formatVnd,
  ownerShare,
  shortId,
  statusMetaOf,
  timelineOf,
  TIMELINE_PAST,
} from '../utils/depositLabels';
import { appAlert } from '../../../shared/components/AppDialog';
import { ApiError } from '../../../shared/api/apiClient';
import { useWalletStore } from '../../wallet/store/useWalletStore';

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(-2).map(w => w[0]?.toUpperCase()).join('') || '?';

const Card = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => (
  <Animated.View entering={FadeInDown.delay(delay).duration(400)}>
    <View className="p-5 bg-card rounded-[28px]" style={styles.card}>
      {children}
    </View>
  </Animated.View>
);

const OrderDetailScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const { id } = useRoute<LandlordRoute<'OrderDetail'>>().params;
  const insets = useSafeAreaInsets();
  const fromList = useLandlordDepositStore(s => s.deposits.find(d => d.id === id));
  const withdrawals = useLandlordDepositStore(s => s.withdrawals);
  const { replace, loadTenant } = useLandlordDepositStore.getState();
  const [busy, setBusy] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const bank = useWalletStore(s => s.bank);
  useEffect(() => {
    if (bank === undefined) useWalletStore.getState().loadBank();
  }, [bank]);
  const [reloading, setReloading] = useState(false);
  const reloadOrder = async () => {
    setReloading(true);
    try {
      await useLandlordDepositStore.getState().load();
      if (fetched.data) fetched.reload();
    } finally {
      setReloading(false);
    }
  };

  const fetched = useAsync(
    () => (fromList ? Promise.resolve(null) : landlordApi.deposit(id)),
    [id, !!fromList],
  );
  const deposit: Deposit | null = fromList ?? fetched.data;

  const tenant = useLandlordDepositStore(s => (deposit ? s.tenants[deposit.tenantId] : undefined));
  const listing = useLandlordDepositStore(s => (deposit ? s.listings[deposit.listingId] : undefined));
  useEffect(() => {
    if (deposit) loadTenant(deposit.tenantId);
  }, [deposit, loadTenant]);

  if (!deposit) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <ScreenHeader title="Chi tiết đơn" />
        {fetched.loading ? <LoadingView /> : <ErrorView message={fetched.error ?? undefined} onRetry={fetched.reload} />}
      </SafeAreaView>
    );
  }

  const meta = statusMetaOf(deposit, withdrawals);
  const withdrawal = activeWithdrawalOf(deposit, withdrawals);
  const failed = failedWithdrawalOf(deposit, withdrawals);
  const awaitingConfirm = withdrawal?.status === 'COMPLETED' && !withdrawal.ownerConfirmedAt;
  const share = ownerShare(deposit);
  const refunded = deposit.status === 'REFUNDED' ? deposit.amountVnd - share : 0;
  const steps = timelineOf(deposit, withdrawal);
  const currentStep = steps.reduce((last, s, i) => (s.at ? i : last), -1);

  const run = async (action: () => Promise<Deposit>, done: string) => {
    setBusy(true);
    try {
      const d = await action();
      replace(d);
      if (!fromList) fetched.setData(d);
      appAlert('Đã cập nhật', done);
    } catch (e) {
      appAlert('Chưa thực hiện được', getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const askBank = () =>
    appAlert('Chưa có tài khoản nhận tiền', 'Khai báo tài khoản ngân hàng để admin chuyển tiền rút về cho bạn.', [
      { text: 'Để sau', style: 'cancel' },
      { text: 'Cập nhật tài khoản', onPress: () => navigation.navigate('BankAccount') },
    ]);

  const withdraw = () => {
    if (bank === null) return askBank();
    if (!bank) return appAlert('Đang tải tài khoản nhận tiền', 'Vui lòng thử lại sau giây lát.');
    const what = deposit.status === 'REFUNDED' ? 'phần 30% còn lại của đơn' : 'tiền cọc của đơn';
    appAlert(
      'Xác nhận rút tiền?',
      `Rút ${formatVnd(share)} (${what} ${shortId(deposit.id)}) về tài khoản ${bank.bankName} •••• ${bank.accountLast4} — ${bank.accountHolder}.`,
      [
        { text: 'Không', style: 'cancel' },
        {
          text: 'Rút tiền',
          onPress: async () => {
            setWithdrawing(true);
            try {
              await useWalletStore.getState().createWithdrawal(deposit.id);
              await useLandlordDepositStore.getState().load();
              appAlert(
                'Đã gửi yêu cầu rút tiền',
                `Đợi admin chuyển ${formatVnd(share)} về ${bank.bankName} •••• ${bank.accountLast4}. Admin chuyển xong sẽ gửi kèm chứng từ để bạn xác nhận.`,
                [
                  { text: 'Đóng', style: 'cancel' },
                  { text: 'Xem lịch sử rút tiền', onPress: () => navigation.navigate('WithdrawalHistory') },
                ],
              );
            } catch (e) {
              if (e instanceof ApiError && e.code === 'PAYMENT_BANK_ACCOUNT_MISSING') askBank();
              else appAlert('Chưa rút được tiền', getErrorMessage(e));
            } finally {
              setWithdrawing(false);
            }
          },
        },
      ],
    );
  };

  const openReceipt = () =>
    withdrawal?.receiptUrl
      ? setViewingReceipt(true)
      : appAlert('Chưa có biên lai', 'Bấm tải lại ở góc trên để lấy biên lai mới nhất.');

  const confirmReceived = () => {
    if (!withdrawal) return;
    appAlert('Đã nhận được tiền?', `Bạn xác nhận đã nhận ${formatVnd(withdrawal.amountVnd)} vào tài khoản.`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đã nhận',
        onPress: async () => {
          setConfirming(true);
          try {
            await useWalletStore.getState().confirmReceived(withdrawal.id);
            await useLandlordDepositStore.getState().load();
            setViewingReceipt(false);
            appAlert('Đã xác nhận nhận tiền', `${formatVnd(withdrawal.amountVnd)} của đơn ${shortId(deposit.id)}.`);
          } catch (e) {
            appAlert('Chưa xác nhận được', getErrorMessage(e));
          } finally {
            setConfirming(false);
          }
        },
      },
    ]);
  };

  const confirmMoveOut = () =>
    appAlert('Xác nhận trả phòng?', 'Người thuê đã trả phòng, tin sẽ về trạng thái Khả dụng.', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xác nhận',
        onPress: () => run(() => landlordApi.confirmMoveOut(deposit.id), 'Đã xác nhận người thuê trả phòng.'),
      },
    ]);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader
        title={`Đơn ${shortId(deposit.id)}`}
        right={
          <View className="flex-row items-center gap-2">
            <StatusBadge label={meta.label} tone={meta.tone} />
            <ReloadButton onPress={reloadOrder} loading={reloading} />
          </View>
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      >
        <Card>
          <Pressable
            onPress={() => navigation.navigate('PropertyManagementDetail', { id: deposit.listingId })}
            className="flex-row items-center gap-3.5 active:opacity-70"
          >
            <ListingThumb listingId={deposit.listingId} size={52} />
            <View className="flex-1">
              <Text numberOfLines={2} className="text-base text-foreground font-jakarta-semibold">
                {deposit.listingTitle}
              </Text>
              {listing ? (
                <Text className="mt-0.5 text-sm text-muted-foreground font-jakarta">
                  {formatVnd(listing.priceVnd)}
                  {listing.listingType === 'RENT' ? ' / tháng' : ''}
                </Text>
              ) : null}
            </View>
            <ChevronRight size={18} color={COLORS.iconIdle} />
          </Pressable>
        </Card>

        <Card delay={60}>
          <View className="flex-row items-center gap-3">
            <View className="items-center justify-center w-12 h-12 rounded-full bg-secondary">
              <Text className="text-sm text-foreground font-jakarta-semibold">
                {initials(tenant?.fullName ?? '')}
              </Text>
            </View>
            <View className="flex-1">
              <Text numberOfLines={1} className="text-base text-foreground font-jakarta-semibold">
                {tenant?.fullName ?? 'Người thuê'}
              </Text>
              <Text className="text-sm text-muted-foreground font-jakarta">
                {tenant?.phone ?? 'Chưa có số điện thoại'}
              </Text>
            </View>
            <ChatWithUserButton userId={deposit.tenantId} />
            {tenant?.phone ? (
              <Pressable
                onPress={() => Linking.openURL(`tel:${tenant.phone}`)}
                accessibilityLabel="Gọi người thuê"
                className="items-center justify-center rounded-full w-11 h-11 bg-background active:opacity-70"
              >
                <Phone size={18} color={COLORS.foreground} />
              </Pressable>
            ) : null}
          </View>
        </Card>

        <Card delay={120}>
          <Text className="mb-3 text-base text-foreground font-jakarta">Tiến trình đơn</Text>
          {steps.map((s, i) => {
            const done = !!s.at;
            const current = i === currentStep;
            const last = i === steps.length - 1;
            return (
              <View key={s.label} className="flex-row gap-3">
                <View className="items-center w-3.5">
                  <View
                    className={`w-3.5 h-3.5 rounded-full border-2 ${
                      current ? 'border-foreground bg-foreground' : done ? 'border-foreground bg-card' : 'border-border bg-card'
                    }`}
                  />
                  {!last ? (
                    <View className="flex-1 w-0.5 my-1" style={{ backgroundColor: done ? TIMELINE_PAST : COLORS.border }} />
                  ) : null}
                </View>
                <View className={`flex-1 flex-row items-start justify-between gap-2 ${last ? '' : 'pb-4'}`}>
                  <Text
                    className={`flex-1 text-sm ${done ? 'text-foreground' : 'text-muted-foreground'} ${
                      current ? 'font-jakarta-semibold' : 'font-jakarta'
                    }`}
                  >
                    {s.label}
                  </Text>
                  <Text className="text-xs text-muted-foreground font-jakarta">{dateTime(s.at)}</Text>
                </View>
              </View>
            );
          })}
        </Card>

        <Card delay={180}>
          <View className="gap-2.5">
            <View className="flex-row justify-between">
              <Text className="text-sm text-muted-foreground font-jakarta">Tiền cọc</Text>
              <Money value={deposit.amountVnd} className="text-sm text-foreground" />
            </View>
            <View className="flex-row justify-between">
              <Text className="text-sm text-muted-foreground font-jakarta">Đã hoàn người thuê</Text>
              <Money value={refunded} className="text-sm text-foreground" />
            </View>
            <View className="flex-row items-end justify-between pt-3 mt-1 border-t border-border">
              <Text className="text-base text-foreground font-jakarta">Bạn được rút</Text>
              <Money value={share} className="text-[28px] leading-[34px] text-foreground" />
            </View>
            {deposit.status === 'REFUNDED' ? (
              <Text className="text-xs leading-5 text-muted-foreground font-jakarta">
                Người thuê hủy cọc trong 48 giờ nên được hoàn 70%. Bạn được giữ 30% và rút một lần.
              </Text>
            ) : null}
            {failed ? (
              <Text className="text-xs leading-5 text-destructive font-jakarta">
                Lệnh rút bị từ chối{failed.reason ? `: ${failed.reason}` : ''}
              </Text>
            ) : null}
            {share === 0 ? (
              <Text className="text-xs leading-5 text-muted-foreground font-jakarta">
                Tiền cọc đang ở ví trung gian. Bạn rút được khi người thuê nhận phòng hoặc hết hạn khiếu nại.
              </Text>
            ) : null}
          </View>
        </Card>

        <View className="gap-3 mt-1">
          {deposit.allowedActions.includes('CONFIRM_MOVE_OUT') ? (
            <PrimaryButton title="Xác nhận người thuê đã trả phòng" loading={busy} onPress={confirmMoveOut} />
          ) : null}
          {canWithdraw(deposit, withdrawals) ? (
            <PrimaryButton
              title={failed ? `Tạo lại lệnh rút ${formatVnd(share)}` : `Rút ${formatVnd(share)}`}
              loading={withdrawing}
              onPress={withdraw}
            />
          ) : null}
          {withdrawal?.status === 'COMPLETED' ? (
            <PrimaryButton
              variant={awaitingConfirm ? 'light' : 'dark'}
              title="Xem biên lai"
              onPress={openReceipt}
            />
          ) : null}
          {awaitingConfirm ? (
            <PrimaryButton title="Đã nhận tiền" loading={confirming} onPress={confirmReceived} />
          ) : null}
        </View>
      </ScrollView>
      {withdrawal?.receiptUrl ? (
        <ReceiptViewer
          visible={viewingReceipt}
          url={withdrawal.receiptUrl}
          subtitle={`Đơn ${shortId(deposit.id)} · ${formatVnd(withdrawal.amountVnd)}`}
          onClose={() => setViewingReceipt(false)}
          onExpired={() => useLandlordDepositStore.getState().load()}
          footer={
            awaitingConfirm ? (
              <PrimaryButton title="Đã nhận tiền" loading={confirming} onPress={confirmReceived} />
            ) : null
          }
        />
      ) : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
});

export default OrderDetailScreen;
