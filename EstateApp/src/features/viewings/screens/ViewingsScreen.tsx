import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  CalendarDays,
  MessageSquareWarning,
  Phone,
  StickyNote,
  UserRound,
} from 'lucide-react-native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import ReloadButton from '../../../shared/components/ReloadButton';
import StatusBadge from '../../../shared/components/StatusBadge';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '../../../shared/components/StateViews';
import { useAsync } from '../../../shared/hooks/useAsync';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { ClientNavProp, LandlordNavProp } from '../../../navigation/types';
import InfoSheet from '../../../shared/components/InfoSheet';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { formatDateTime } from '../../deposits/utils/formatDateTime';
import { listingsApi } from '../../listings/api/listings.api';
import Chip from '../../listings/components/Chip';
import { viewingsApi } from '../api/viewings.api';
import DeclineSheet from '../components/DeclineSheet';
import { Viewing, ViewingStatus } from '../types/viewings.types';
import {
  LANDLORD_VIEWING_STATUS,
  TENANT_VIEWING_STATUS,
} from '../utils/viewingLabels';
import { appAlert } from '../../../shared/components/AppDialog';

const ICON_NUDGE = { marginTop: 2 };

type Filter = 'ALL' | ViewingStatus;
const FILTERS: Filter[] = [
  'ALL',
  'REQUESTED',
  'CONFIRMED',
  'CANCEL_REQUESTED',
  'DECLINED',
  'CANCELLED',
];

const TenantLine = ({ tenantId }: { tenantId: string }) => {
  const tenant = useAsync(() => listingsApi.owner(tenantId), [tenantId]);
  if (!tenant.data) return null;
  const phone = tenant.data.phone;
  return (
    <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
      <View className="flex-row items-center gap-1">
        <UserRound size={13} color={COLORS.mutedForeground} />
        <Text className="text-xs text-foreground font-jakarta-semibold">
          {tenant.data.fullName}
        </Text>
      </View>
      {phone ? (
        <Pressable
          onPress={() => Linking.openURL(`tel:${phone}`)}
          hitSlop={6}
          className="flex-row items-center gap-1"
        >
          <Phone size={13} color={COLORS.mutedForeground} />
          <Text className="text-xs underline text-foreground font-jakarta-medium">
            {phone}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const RowButton = ({
  title,
  variant = 'light',
  onPress,
}: {
  title: string;
  variant?: 'dark' | 'light' | 'danger';
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    className={`flex-1 items-center py-2.5 rounded-full border active:opacity-80 ${
      variant === 'dark'
        ? 'bg-foreground border-foreground'
        : variant === 'danger'
        ? 'bg-card border-rose-200'
        : 'bg-card border-border'
    }`}
  >
    <Text
      className={`text-sm font-jakarta-semibold ${
        variant === 'dark'
          ? 'text-primary-foreground'
          : variant === 'danger'
          ? 'text-rose-600'
          : 'text-foreground'
      }`}
    >
      {title}
    </Text>
  </Pressable>
);

const ViewingsScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const isLandlord = useAuthStore(s => s.user?.role === 'LANDLORD');
  const STATUS = isLandlord ? LANDLORD_VIEWING_STATUS : TENANT_VIEWING_STATUS;

  const { data, setData, loading, refreshing, error, reload, refresh } =
    useAsync(() => viewingsApi.mine(), []);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [declining, setDeclining] = useState<Viewing | null>(null);
  const [info, setInfo] = useState<Viewing | null>(null);
  const landlordNav = useNavigation<LandlordNavProp>();
  const infoTenant = useAsync(
    () =>
      info && isLandlord
        ? listingsApi.owner(info.tenantId)
        : Promise.resolve(null),
    [info?.tenantId, isLandlord],
  );
  const openListing = (v: Viewing) => {
    setInfo(null);
    if (isLandlord)
      landlordNav.navigate('PropertyManagementDetail', { id: v.listingId });
    else
      navigation.navigate('PropertyDetail', {
        id: v.listingId,
        title: v.listingTitle,
      });
  };
  const [busy, setBusy] = useState(false);

  const all = useMemo(() => data ?? [], [data]);
  const list = all.filter(v => filter === 'ALL' || v.status === filter);
  const count = (f: Filter) =>
    all.filter(v => f === 'ALL' || v.status === f).length;

  const apply = async (call: () => Promise<Viewing>, done: string) => {
    setBusy(true);
    try {
      const updated = await call();
      setData(all.map(v => (v.id === updated.id ? updated : v)));
      appAlert(done);
      return true;
    } catch (e) {
      appAlert('Không thực hiện được', getErrorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const ask = (
    title: string,
    message: string,
    confirm: string,
    run: () => void,
  ) =>
    appAlert(title, message, [
      { text: 'Không', style: 'cancel' },
      { text: confirm, onPress: run },
    ]);

  const cancel = (v: Viewing) =>
    ask(
      'Hủy lịch xem?',
      v.status === 'CONFIRMED'
        ? 'Lịch đã được chủ trọ xác nhận nên cần chủ trọ đồng ý hủy.'
        : 'Yêu cầu xem nhà sẽ bị hủy ngay.',
      'Hủy lịch',
      () =>
        apply(
          () => viewingsApi.cancel(v.id),
          v.status === 'CONFIRMED'
            ? 'Đã gửi yêu cầu hủy, đợi chủ trọ xác nhận'
            : 'Đã hủy lịch hẹn',
        ),
    );

  const accept = (v: Viewing) =>
    ask(
      'Xác nhận lịch xem?',
      'Người thuê sẽ thấy trạng thái "Đã đặt lịch hẹn". Hai bên hẹn giờ qua chat.',
      'Xác nhận',
      () =>
        apply(
          () => viewingsApi.respond(v.id, 'ACCEPT'),
          'Đã xác nhận lịch hẹn',
        ),
    );

  const approveCancel = (v: Viewing) =>
    ask(
      'Đồng ý hủy lịch?',
      'Người thuê đã xin hủy lịch xem này.',
      'Đồng ý hủy',
      () =>
        apply(
          () => viewingsApi.respond(v.id, 'APPROVE_CANCEL'),
          'Đã xác nhận hủy lịch hẹn',
        ),
    );

  const decline = async (reason: string) => {
    if (!declining) return;
    const ok = await apply(
      () => viewingsApi.respond(declining.id, 'DECLINE', reason),
      'Đã từ chối lịch hẹn',
    );
    if (ok) setDeclining(null);
  };

  const renderItem = ({ item: v }: { item: Viewing }) => (
    <Pressable onPress={() => setInfo(v)} className="active:opacity-90">
      <View className="gap-2.5 p-4 border rounded-3xl bg-card border-border">
        <Pressable
          onPress={() =>
            navigation.navigate('PropertyDetail', {
              id: v.listingId,
              title: v.listingTitle,
            })
          }
          disabled={isLandlord}
        >
          <Text
            numberOfLines={2}
            className="text-base text-foreground font-jakarta-bold"
          >
            {v.listingTitle}
          </Text>
        </Pressable>
        <View className="flex-row items-center justify-between gap-2">
          <StatusBadge {...STATUS[v.status]} />
          <Text className="text-xs text-muted-foreground font-jakarta">
            Gửi lúc {formatDateTime(v.createdAt)}
          </Text>
        </View>

        {isLandlord ? <TenantLine tenantId={v.tenantId} /> : null}

        {v.cancelReason === 'LISTING_DEPOSITED' ? (
          <Text className="text-xs text-muted-foreground font-jakarta">
            Tự hủy vì căn đã có người đặt cọc
          </Text>
        ) : null}
        {v.note ? (
          <View className="flex-row items-start gap-1.5">
            <StickyNote
              size={14}
              color={COLORS.mutedForeground}
              style={ICON_NUDGE}
            />
            <Text className="flex-1 text-sm text-foreground font-jakarta">
              {v.note}
            </Text>
          </View>
        ) : null}
        {v.status === 'DECLINED' && v.responseNote ? (
          <View className="flex-row items-start gap-1.5">
            <MessageSquareWarning
              size={14}
              color="#e11d48"
              style={ICON_NUDGE}
            />
            <Text className="flex-1 text-sm text-rose-600 font-jakarta">
              Lý do từ chối: {v.responseNote}
            </Text>
          </View>
        ) : null}
        {v.status === 'CONFIRMED' && v.responseNote ? (
          <View className="flex-row items-start gap-1.5">
            <StickyNote
              size={14}
              color={COLORS.mutedForeground}
              style={ICON_NUDGE}
            />
            <Text className="flex-1 text-sm text-muted-foreground font-jakarta">
              Ghi chú xác nhận: {v.responseNote}
            </Text>
          </View>
        ) : null}

        {!isLandlord &&
        (v.status === 'REQUESTED' || v.status === 'CONFIRMED') ? (
          <View className="flex-row gap-2 pt-1">
            <RowButton
              title="Hủy lịch"
              variant="danger"
              onPress={() => cancel(v)}
            />
          </View>
        ) : null}
        {isLandlord && v.status === 'REQUESTED' ? (
          <View className="flex-row gap-2 pt-1">
            <RowButton
              title="Từ chối"
              variant="danger"
              onPress={() => setDeclining(v)}
            />
            <RowButton
              title="Xác nhận"
              variant="dark"
              onPress={() => accept(v)}
            />
          </View>
        ) : null}
        {isLandlord && v.status === 'CANCEL_REQUESTED' ? (
          <View className="flex-row gap-2 pt-1">
            <RowButton
              title="Xác nhận hủy"
              variant="danger"
              onPress={() => approveCancel(v)}
            />
          </View>
        ) : null}
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader
        title="Lịch xem nhà"
        right={<ReloadButton onPress={refresh} loading={refreshing} />}
      />

      {loading ? (
        <LoadingView />
      ) : error && !data ? (
        <ErrorView message={error} onRetry={reload} />
      ) : (
        <>
          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2 px-5 py-2"
            >
              {FILTERS.map(f => (
                <Chip
                  key={f}
                  label={`${f === 'ALL' ? 'Tất cả' : STATUS[f].label} ${count(
                    f,
                  )}`}
                  active={filter === f}
                  onPress={() => setFilter(f)}
                />
              ))}
            </ScrollView>
          </View>
          <FlatList
            data={list}
            keyExtractor={v => v.id}
            renderItem={renderItem}
            contentContainerClassName="gap-3 px-5 pt-2 pb-10 grow"
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={refresh}
                tintColor={COLORS.foreground}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon={CalendarDays}
                title="Chưa có lịch xem"
                description={
                  isLandlord
                    ? 'Khi người thuê đặt lịch xem tin của bạn, yêu cầu sẽ hiện ở đây.'
                    : 'Bấm "Đặt lịch xem" ở trang chi tiết tin để gửi yêu cầu tới chủ trọ.'
                }
              />
            }
          />
        </>
      )}

      <InfoSheet
        visible={!!info}
        onClose={() => setInfo(null)}
        title="Lịch xem nhà"
        headline={info?.listingTitle}
        status={info ? STATUS[info.status] : undefined}
        rows={
          info
            ? [
                {
                  label: 'Người thuê',
                  value: isLandlord
                    ? infoTenant.data?.fullName ??
                      (infoTenant.loading ? 'Đang tải…' : null)
                    : null,
                },
                {
                  label: 'Số điện thoại',
                  value: isLandlord ? infoTenant.data?.phone ?? null : null,
                },
                { label: 'Gửi lúc', value: formatDateTime(info.createdAt) },
                {
                  label: 'Chủ trọ xác nhận lúc',
                  value: info.confirmedAt
                    ? formatDateTime(info.confirmedAt)
                    : null,
                },
                {
                  label: 'Xin hủy lúc',
                  value: info.cancelRequestedAt
                    ? formatDateTime(info.cancelRequestedAt)
                    : null,
                },
                { label: 'Lời nhắn người thuê', value: info.note },
                {
                  label:
                    info.status === 'DECLINED'
                      ? 'Lý do từ chối'
                      : 'Lời nhắn chủ trọ',
                  value: info.responseNote,
                  tone: info.status === 'DECLINED' ? 'danger' : 'default',
                },
                {
                  label: 'Lý do hủy',
                  value:
                    info.cancelReason === 'LISTING_DEPOSITED'
                      ? 'Căn đã có người đặt cọc'
                      : null,
                },
              ]
            : []
        }
        footer={
          info ? (
            <PrimaryButton
              title="Xem tin đăng"
              onPress={() => openListing(info)}
            />
          ) : null
        }
      />
      <DeclineSheet
        visible={!!declining}
        sending={busy}
        onClose={() => setDeclining(null)}
        onSubmit={decline}
      />
    </SafeAreaView>
  );
};

export default ViewingsScreen;
