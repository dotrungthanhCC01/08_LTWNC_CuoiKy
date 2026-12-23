import React, { useEffect, useState } from 'react';
import {
  Alert,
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
  dateTime,
  formatVnd,
  ownerShare,
  shortId,
  STATUS_META,
  timelineOf,
  TIMELINE_PAST,
} from '../utils/depositLabels';

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(-2).map(w => w[0]?.toUpperCase()).join('') || '?';

const Card = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => (
  <Animated.View entering={FadeInDown.delay(delay).duration(400)}>
    <View className="p-5 bg-card rounded-[28px]" style={styles.card}>
      {children}
    </View>
  </Animated.View>
);

// Chi tiết 1 đơn cọc (chủ trọ): GET /deposits/:id, người thuê (GET /users/:id/public),
// nút theo allowedActions của BE (xác nhận đơn, xác nhận trả phòng) + rút tiền khi đơn đã chốt / đã hoàn
const OrderDetailScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const { id } = useRoute<LandlordRoute<'OrderDetail'>>().params;
  const insets = useSafeAreaInsets();
  const fromList = useLandlordDepositStore(s => s.deposits.find(d => d.id === id));
  const withdrawals = useLandlordDepositStore(s => s.withdrawals);
  const { replace, loadTenant } = useLandlordDepositStore.getState();
  const [busy, setBusy] = useState(false);

  // Mở từ thông báo khi danh sách chưa tải: gọi thẳng BE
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

  const meta = STATUS_META[deposit.status];
  const withdrawal = activeWithdrawalOf(deposit, withdrawals);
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
      Alert.alert('Đã cập nhật', done);
    } catch (e) {
      Alert.alert('Chưa thực hiện được', getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const confirmMoveOut = () =>
    Alert.alert('Xác nhận trả phòng?', 'Người thuê đã trả phòng, tin sẽ về trạng thái Khả dụng.', [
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
        right={<StatusBadge label={meta.label} tone={meta.tone} />}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      >
        {/* Tin đăng */}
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

        {/* Người thuê */}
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

        {/* Dòng thời gian */}
        <Card delay={120}>
          <Text className="mb-3 text-base text-foreground font-jakarta">Tiến trình đơn</Text>
          {steps.map((s, i) => {
            const done = !!s.at;
            const current = i === currentStep;
            const last = i === steps.length - 1;
            return (
              <View key={s.label} className="flex-row gap-3">
                {/* Chấm + đường nối xuống mốc sau */}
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

        {/* Tiền */}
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
            {share === 0 ? (
              <Text className="text-xs leading-5 text-muted-foreground font-jakarta">
                Tiền cọc đang ở ví trung gian. Bạn rút được khi người thuê nhận phòng hoặc hết hạn khiếu nại.
              </Text>
            ) : null}
          </View>
        </Card>

        {/* Hành động: theo allowedActions của BE */}
        <View className="gap-3 mt-1">
          {deposit.allowedActions.includes('ACKNOWLEDGE') ? (
            <PrimaryButton
              title="Xác nhận đã nhận đơn"
              loading={busy}
              onPress={() => run(() => landlordApi.acknowledge(deposit.id), 'Bạn đã xác nhận đơn này.')}
            />
          ) : null}
          {deposit.allowedActions.includes('CONFIRM_MOVE_OUT') ? (
            <PrimaryButton title="Xác nhận người thuê đã trả phòng" loading={busy} onPress={confirmMoveOut} />
          ) : null}
          {canWithdraw(deposit, withdrawals) ? (
            <PrimaryButton
              title={`Rút ${formatVnd(share)}`}
              onPress={() => navigation.navigate('Withdraw', { depositId: deposit.id })}
            />
          ) : withdrawal ? (
            <PrimaryButton
              variant="light"
              title={withdrawal.status === 'PENDING' ? 'Đã tạo lệnh rút · chờ admin chuyển' : 'Xem lệnh rút'}
              onPress={() => navigation.navigate('WithdrawalHistory')}
            />
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
});

export default OrderDetailScreen;
