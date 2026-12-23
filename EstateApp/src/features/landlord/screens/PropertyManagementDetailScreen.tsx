import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  RotateCw,
} from 'lucide-react-native';
import { toDeviceUrl } from '../../../shared/api/apiClient';
import Money from '../../../shared/components/Money';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import StatusBadge from '../../../shared/components/StatusBadge';
import MiniMap from '../../listings/components/MiniMap';
import { COLORS } from '../../../shared/theme/colors';
import { LandlordNavProp, LandlordRoute } from '../../../navigation/types';
import { useLandlordDepositStore } from '../store/useLandlordDepositStore';
import { useMyListingStore } from '../store/useMyListingStore';
import { dateTime, formatVnd, statusMetaOf } from '../utils/depositLabels';
import { Deposit } from '../types/landlord.types';
import {
  AMENITIES,
  APPROVAL_META,
  LISTING_STATUS_META,
  LISTING_TYPE_LABEL,
  PROPERTY_TYPE_LABEL,
} from '../utils/listingForm';

const HERO = 300;

const Panel = ({
  title,
  children,
  delay = 0,
}: {
  title: string;
  children: React.ReactNode;
  delay?: number;
}) => (
  <Animated.View entering={FadeInDown.delay(delay).duration(400)}>
    <View className="gap-2">
      <Text className="ml-1 text-sm text-muted-foreground font-jakarta-medium">
        {title}
      </Text>
      <View className="px-5 py-1 bg-card rounded-[28px]" style={styles.card}>
        {children}
      </View>
    </View>
  </Animated.View>
);

const InfoRow = ({
  label,
  value,
  divider,
}: {
  label: string;
  value: string;
  divider?: boolean;
}) => (
  <View
    className={`flex-row items-start justify-between gap-4 py-3.5 ${
      divider ? 'border-t border-border' : ''
    }`}
  >
    <Text className="text-sm text-muted-foreground font-jakarta">{label}</Text>
    <Text className="flex-1 text-sm text-right text-foreground font-jakarta-medium">
      {value}
    </Text>
  </View>
);

const OrderRow = ({
  order,
  onPress,
  divider,
}: {
  order: Deposit;
  onPress: () => void;
  divider?: boolean;
}) => {
  const withdrawals = useLandlordDepositStore(s => s.withdrawals);
  const meta = statusMetaOf(order, withdrawals);
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center gap-3 py-3.5 active:opacity-70 ${
        divider ? 'border-t border-border' : ''
      }`}
    >
      <View className="flex-1 gap-0.5">
        <Text className="text-[15px] text-foreground font-jakarta-semibold">
          {formatVnd(order.amountVnd)}
        </Text>
        <Text className="text-xs text-muted-foreground font-jakarta">
          Đặt lúc {dateTime(order.paidAt ?? order.createdAt)}
        </Text>
      </View>
      <StatusBadge label={meta.label} tone={meta.tone} />
      <ChevronRight size={18} color={COLORS.iconIdle} />
    </Pressable>
  );
};

const PropertyManagementDetailScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const { id } = useRoute<LandlordRoute<'PropertyManagementDetail'>>().params;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const listing = useMyListingStore(s => s.listings.find(l => l.id === id));
  const { loaded, loading, error, load } = useMyListingStore();
  const deposits = useLandlordDepositStore(s => s.deposits);
  const loadDeposits = useLandlordDepositStore(s => s.load);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Record<number, true>>({});

  useEffect(() => {
    load();
    loadDeposits();
  }, [load, loadDeposits]);

  const images = useMemo(
    () =>
      [...(listing?.images ?? [])]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(i => i.url),
    [listing?.images],
  );
  const orders = deposits
    .filter(d => d.listingId === id && d.status !== 'PENDING_PAYMENT' && d.status !== 'EXPIRED' && d.status !== 'CANCELLED')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (!listing) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
        {loading || !loaded ? (
          <LoadingView />
        ) : (
          <ErrorView
            message={error ?? 'Không tìm thấy tin này.'}
            onRetry={load}
          />
        )}
      </View>
    );
  }

  const status = LISTING_STATUS_META[listing.status];
  const approval = APPROVAL_META[listing.approvalStatus];
  const isRent = listing.listingType === 'RENT';
  const rooms = [
    `${listing.areaM2.toLocaleString('vi-VN')} m²`,
    listing.bedrooms != null ? `${listing.bedrooms} PN` : null,
    listing.bathrooms != null ? `${listing.bathrooms} WC` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const amenities = AMENITIES.filter(a =>
    listing.amenities.includes(a.code),
  ).map(a => a.label);

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={load}
            tintColor={COLORS.foreground}
          />
        }
      >
        <View style={{ height: HERO + insets.top }}>
          {images.length ? (
            <FlatList
              data={images}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(u, i) => `${i}-${u}`}
              onMomentumScrollEnd={e =>
                setIndex(Math.round(e.nativeEvent.contentOffset.x / width))
              }
              renderItem={({ item, index: i }) =>
                failed[i] ? (
                  <View
                    style={{ width, height: HERO + insets.top }}
                    className="items-center justify-center bg-secondary"
                  >
                    <Building2 size={44} color={COLORS.mutedForeground} />
                  </View>
                ) : (
                  <Image
                    source={{ uri: toDeviceUrl(item) }}
                    onError={() => setFailed(f => ({ ...f, [i]: true }))}
                    style={{ width, height: HERO + insets.top }}
                    className="bg-secondary"
                  />
                )
              }
            />
          ) : (
            <View className="items-center justify-center flex-1 gap-2 bg-secondary">
              <Building2 size={44} color={COLORS.mutedForeground} />
              <Text className="text-sm text-muted-foreground font-jakarta">
                Chưa có ảnh
              </Text>
            </View>
          )}
          <Pressable
            onPress={navigation.goBack}
            accessibilityLabel="Quay lại"
            style={{ top: insets.top + 8 }}
            className="absolute items-center justify-center w-12 h-12 rounded-full left-5 bg-card/90"
          >
            <ChevronLeft size={22} color={COLORS.foreground} />
          </Pressable>
          {images.length ? (
            <View className="absolute px-3 py-1.5 rounded-full right-5 bottom-10 bg-card/90">
              <Text className="text-xs text-foreground font-jakarta-semibold">
                {index + 1} / {images.length}
              </Text>
            </View>
          ) : null}
        </View>

        <View className="gap-5 px-5 pt-6 -mt-6 bg-background rounded-t-[32px]">
          <Animated.View entering={FadeInDown.duration(400)}>
            <View className="gap-2">
              <View className="flex-row flex-wrap gap-2">
                <StatusBadge label={approval.label} tone={approval.tone} />
                <StatusBadge label={status.label} tone={status.tone} />
              </View>
              <Text className="mt-1 text-2xl text-foreground font-jakarta-bold">
                {listing.title}
              </Text>
              <View className="flex-row items-start gap-1.5">
                <MapPin size={16} color={COLORS.mutedForeground} />
                <Text className="flex-1 text-sm leading-5 text-muted-foreground font-jakarta">
                  {[listing.address, listing.district, listing.city]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              </View>
              <View className="flex-row items-end gap-1 mt-2">
                <Money
                  value={listing.priceVnd}
                  className="text-[30px] leading-[36px] text-foreground"
                />
                {isRent ? (
                  <Text className="pb-1 text-sm text-muted-foreground font-jakarta">
                    / tháng
                  </Text>
                ) : null}
              </View>
            </View>
          </Animated.View>

          {listing.approvalStatus === 'REJECTED' ? (
            <View className="p-4 rounded-2xl bg-rose-50">
              <Text className="text-sm text-rose-700 font-jakarta-semibold">
                Admin từ chối tin
              </Text>
              <Text className="mt-1 text-sm leading-5 text-rose-700 font-jakarta">
                {listing.rejectReason ?? 'Không ghi lý do.'} Sửa lại theo lý do
                trên rồi gửi duyệt lại.
              </Text>
            </View>
          ) : listing.approvalStatus === 'PENDING_REVIEW' ? (
            <View className="flex-row items-center gap-3 p-4 rounded-2xl bg-amber-50">
              <Text className="flex-1 text-sm leading-5 text-amber-700 font-jakarta">
                Tin đang chờ admin duyệt, chưa hiện với người thuê.
              </Text>
              <Pressable
                onPress={load}
                disabled={loading}
                hitSlop={6}
                className="flex-row items-center gap-1.5 px-3 py-2 rounded-full bg-card active:opacity-70"
              >
                {loading ? (
                  <ActivityIndicator size="small" color={COLORS.warning} />
                ) : (
                  <RotateCw size={14} color={COLORS.warning} />
                )}
                <Text className="text-xs text-amber-700 font-jakarta-semibold">
                  Tải lại
                </Text>
              </Pressable>
            </View>
          ) : null}

          <Panel title="Thông tin" delay={60}>
            <InfoRow
              label="Loại"
              value={`${LISTING_TYPE_LABEL[listing.listingType]} · ${
                PROPERTY_TYPE_LABEL[listing.propertyType]
              }`}
            />
            {isRent && listing.depositAmountVnd != null ? (
              <InfoRow
                divider
                label="Tiền cọc"
                value={`${listing.depositAmountVnd.toLocaleString('vi-VN')} đ`}
              />
            ) : null}
            <InfoRow divider label="Diện tích" value={rooms} />
            <InfoRow
              divider
              label="Tiện ích"
              value={amenities.length ? amenities.join(', ') : '—'}
            />
            <InfoRow
              divider
              label="Đăng lúc"
              value={dateTime(listing.createdAt)}
            />
            <InfoRow
              divider
              label="Sửa lần cuối"
              value={dateTime(listing.updatedAt)}
            />
          </Panel>

          {listing.description ? (
            <Panel title="Mô tả" delay={120}>
              <Text className="py-3.5 text-sm leading-6 text-foreground font-jakarta">
                {listing.description}
              </Text>
            </Panel>
          ) : null}

          <Animated.View entering={FadeInDown.delay(240).duration(400)}>
            <View className="p-5 bg-card rounded-[28px]" style={styles.card}>
              <MiniMap
                lat={listing.lat}
                lng={listing.lng}
                address={[listing.address, listing.district, listing.city]
                  .filter(Boolean)
                  .join(', ')}
              />
            </View>
          </Animated.View>

          {orders.length ? (
            <Panel title={`Đơn đặt cọc của tin · ${orders.length}`} delay={300}>
              {orders.map((o, i) => (
                <OrderRow
                  key={o.id}
                  order={o}
                  divider={i > 0}
                  onPress={() => navigation.navigate('OrderDetail', { id: o.id })}
                />
              ))}
            </Panel>
          ) : null}
        </View>
      </ScrollView>

      <View
        className="absolute bottom-0 left-0 right-0 px-5 pt-3 bg-background"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <PrimaryButton
          title={
            listing.approvalStatus === 'REJECTED'
              ? 'Sửa & gửi duyệt lại'
              : 'Sửa tin'
          }
          onPress={() => navigation.navigate('EditProperty', { id })}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
});

export default PropertyManagementDetailScreen;
