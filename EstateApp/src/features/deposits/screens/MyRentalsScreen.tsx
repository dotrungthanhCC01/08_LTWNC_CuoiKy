import React, { useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { CalendarCheck, Home, MapPin, Phone, Wallet } from 'lucide-react-native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import ReloadButton from '../../../shared/components/ReloadButton';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import StatusBadge from '../../../shared/components/StatusBadge';
import { EmptyState, ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { useAsync } from '../../../shared/hooks/useAsync';
import { COLORS } from '../../../shared/theme/colors';
import { formatVndFull } from '../../../shared/utils/formatPrice';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { ClientNavProp } from '../../../navigation/types';
import ChatWithOwnerButton from '../../chat/components/ChatWithOwnerButton';
import { listingsApi } from '../../listings/api/listings.api';
import ListingImage from '../../listings/components/ListingImage';
import { formatListingPrice } from '../../listings/utils/listingLabels';
import { depositsApi } from '../api/deposits.api';
import { Deposit } from '../types/deposits.types';
import { formatDateTime } from '../utils/formatDateTime';
import { appAlert } from '../../../shared/components/AppDialog';

const rentedOf = (deposits: Deposit[]) =>
  deposits
    .filter(d => (d.status === 'RELEASED' || d.status === 'WITHDRAWN') && !d.movedOutAt)
    .sort((a, b) => (b.releasedAt ?? b.createdAt).localeCompare(a.releasedAt ?? a.createdAt));

const InfoRow = ({ icon: Icon, label, value }: { icon: typeof Home; label: string; value: string }) => (
  <View className="flex-row items-center gap-3 py-2.5">
    <Icon size={16} color={COLORS.mutedForeground} />
    <Text className="flex-1 text-sm text-muted-foreground font-jakarta">{label}</Text>
    <Text className="text-sm text-foreground font-jakarta-semibold">{value}</Text>
  </View>
);

const RentalCard = ({ deposit, onChanged }: { deposit: Deposit; onChanged: (d: Deposit) => void }) => {
  const navigation = useNavigation<ClientNavProp>();
  const listing = useAsync(() => listingsApi.detail(deposit.listingId), [deposit.listingId]);
  const owner = useAsync(() => listingsApi.owner(deposit.ownerId), [deposit.ownerId]);
  const [busy, setBusy] = useState(false);
  const l = listing.data;
  const phone = owner.data?.phone;
  const waitingMoveOut = !!deposit.moveOutRequestedAt;

  const run = (title: string, message: string, confirm: string, call: () => Promise<Deposit>) =>
    appAlert(title, message, [
      { text: 'Không', style: 'cancel' },
      {
        text: confirm,
        onPress: async () => {
          setBusy(true);
          try {
            onChanged(await call());
          } catch (e) {
            appAlert('Không thực hiện được', getErrorMessage(e));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);

  return (
    <View className="gap-3 p-3 border rounded-[28px] bg-card border-border">
      <Pressable
        onPress={() => navigation.navigate('PropertyDetail', { id: deposit.listingId, title: deposit.listingTitle })}
        className="flex-row gap-3 active:opacity-80"
      >
        <ListingImage uri={l?.images[0]?.url} className="w-24 h-24 rounded-2xl" iconSize={22} />
        <View className="flex-1 gap-1.5 py-1">
          <Text numberOfLines={2} className="text-base text-foreground font-jakarta-bold">
            {deposit.listingTitle}
          </Text>
          {l ? (
            <View className="flex-row items-center gap-1">
              <MapPin size={13} color={COLORS.mutedForeground} />
              <Text numberOfLines={1} className="flex-1 text-xs text-muted-foreground font-jakarta">
                {[l.address, l.district, l.city].filter(Boolean).join(', ')}
              </Text>
            </View>
          ) : null}
          <StatusBadge
            label={waitingMoveOut ? 'Chờ chủ trọ xác nhận trả phòng' : 'Đang thuê'}
            tone={waitingMoveOut ? 'info' : 'success'}
          />
        </View>
      </Pressable>

      <View className="px-1">
        {l ? <InfoRow icon={Home} label="Giá thuê" value={formatListingPrice(l)} /> : null}
        <InfoRow icon={Wallet} label="Tiền cọc" value={formatVndFull(deposit.amountVnd)} />
        <InfoRow icon={CalendarCheck} label="Nhận phòng" value={formatDateTime(deposit.releasedAt)} />
        {waitingMoveOut ? (
          <InfoRow icon={CalendarCheck} label="Yêu cầu trả phòng" value={formatDateTime(deposit.moveOutRequestedAt)} />
        ) : null}
      </View>

      <View className="flex-row items-center gap-3 p-3 rounded-2xl bg-background">
        <View className="flex-1">
          <Text className="text-xs text-muted-foreground font-jakarta">Chủ trọ</Text>
          <Text numberOfLines={1} className="text-sm text-foreground font-jakarta-semibold">
            {owner.data?.fullName ?? '…'}
          </Text>
        </View>
        <ChatWithOwnerButton ownerId={deposit.ownerId} listingId={deposit.listingId} listingTitle={deposit.listingTitle} />
        {phone ? (
          <Pressable
            onPress={() => Linking.openURL(`tel:${phone}`)}
            className="items-center justify-center w-11 h-11 rounded-full bg-foreground"
          >
            <Phone size={18} color={COLORS.background} />
          </Pressable>
        ) : null}
      </View>

      {deposit.allowedActions.includes('REQUEST_MOVE_OUT') ? (
        <PrimaryButton
          title="Yêu cầu trả phòng"
          variant="light"
          loading={busy}
          onPress={() =>
            run(
              'Yêu cầu trả phòng?',
              'Chủ trọ sẽ nhận được yêu cầu và xác nhận khi bạn đã bàn giao phòng.',
              'Gửi yêu cầu',
              () => depositsApi.requestMoveOut(deposit.id),
            )
          }
        />
      ) : null}
      {deposit.allowedActions.includes('CANCEL_MOVE_OUT') ? (
        <PrimaryButton
          title="Hủy yêu cầu trả phòng"
          variant="light"
          loading={busy}
          onPress={() =>
            run(
              'Hủy yêu cầu trả phòng?',
              'Bạn sẽ tiếp tục thuê như bình thường.',
              'Hủy yêu cầu',
              () => depositsApi.cancelMoveOut(deposit.id),
            )
          }
        />
      ) : null}
    </View>
  );
};

const MyRentalsScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const { data, setData, loading, refreshing, error, reload, refresh } = useAsync(
    () => depositsApi.mine(),
    [],
  );
  const rentals = useMemo(() => rentedOf(data?.items ?? []), [data]);

  const replace = (updated: Deposit) =>
    data && setData({ ...data, items: data.items.map(d => (d.id === updated.id ? updated : d)) });

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader
        title="Quản lý BĐS"
        subtitle="Nhà bạn đang thuê"
        right={<ReloadButton onPress={refresh} loading={refreshing} />}
      />
      {loading ? (
        <LoadingView />
      ) : error && !data ? (
        <ErrorView message={error} onRetry={reload} />
      ) : rentals.length === 0 ? (
        <EmptyState
          icon={Home}
          title="Bạn chưa thuê nhà nào"
          description="Sau khi đặt cọc và xác nhận đã nhận phòng, nơi bạn đang thuê sẽ hiện ở đây."
          actionLabel="Tìm phòng"
          onAction={() => navigation.navigate('ClientTabs', { screen: 'SearchTab' })}
        />
      ) : (
        <ScrollView
          contentContainerClassName="gap-4 px-5 pt-2 pb-10"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.foreground} />}
        >
          {rentals.length ? (
            <Text className="text-base text-foreground font-jakarta-bold">
              Đang thuê{rentals.length > 1 ? ` (${rentals.length} nơi)` : ''}
            </Text>
          ) : null}
          {rentals.map(d => (
            <RentalCard key={d.id} deposit={d} onChanged={replace} />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

export default MyRentalsScreen;
