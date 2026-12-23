import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { depositsApi } from '../../deposits/api/deposits.api';
import { isOverduePending } from '../../deposits/utils/depositStatus';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  Bath,
  BedDouble,
  ChevronLeft,
  House,
  Images,
  MapPin,
  Phone,
  Ruler,
  ShieldCheck,
} from 'lucide-react-native';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { useAsync } from '../../../shared/hooks/useAsync';
import { COLORS } from '../../../shared/theme/colors';
import { ClientNavProp, ClientRoute } from '../../../navigation/types';
import FavoriteButton from '../../favorites/components/FavoriteButton';
import ChatWithOwnerButton from '../../chat/components/ChatWithOwnerButton';
import BookViewingButton, { ViewingClosedNote } from '../../viewings/components/BookViewingButton';
import MiniMap from '../components/MiniMap';
import { listingsApi } from '../api/listings.api';
import ListingImage from '../components/ListingImage';
import TypeBadge from '../components/TypeBadge';
import { ListingDetail, ListingSummary } from '../types/listing.types';
import {
  AMENITIES,
  formatArea,
  formatPriceShort,
  PROPERTY_TYPE_LABEL,
  STATUS_LABEL,
} from '../utils/listingLabels';
import { formatVndFull } from '../../../shared/utils/formatPrice';
import { appAlert } from '../../../shared/components/AppDialog';

const HERO_HEIGHT = 380;
const DESC_LINES = 4;

const toSummary = (d: ListingDetail): ListingSummary => ({
  ...d,
  coverImageUrl: d.images[0]?.url ?? null,
});

const Stat = ({ icon: Icon, label }: { icon: typeof Ruler; label: string }) => (
  <View className="flex-row items-center gap-1.5 px-3.5 py-2 rounded-full bg-card/90">
    <Icon size={15} color={COLORS.foreground} />
    <Text className="text-xs text-foreground font-jakarta-semibold">{label}</Text>
  </View>
);

const Feature = ({ icon: Icon, label }: { icon: typeof Ruler; label: string }) => (
  <View className="items-start flex-1 gap-3 p-4 rounded-2xl bg-background">
    <Icon size={22} color={COLORS.foreground} />
    <Text className="text-sm text-foreground font-jakarta-semibold">{label}</Text>
  </View>
);

const call = (phone: string) =>
  Linking.openURL(`tel:${phone}`).catch(() =>
    appAlert('Không mở được', `Số điện thoại: ${phone}`),
  );

const PropertyDetailScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const { id } = useRoute<ClientRoute<'PropertyDetail'>>().params;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [imageIndex, setImageIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [descLong, setDescLong] = useState(false);

  const detail = useAsync(() => listingsApi.detail(id), [id]);
  const myHold = useAsync(
    () =>
      depositsApi
        .mine()
        .then(r => r.items.find(d => d.listingId === id && d.status === 'PENDING_PAYMENT' && !isOverduePending(d)) ?? null)
        .catch(() => null),
    [id],
  );
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      detail.refresh();
      myHold.refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  const listing = detail.data;
  const owner = useAsync(
    () => (listing ? listingsApi.owner(listing.ownerId) : Promise.resolve(null)),
    [listing?.ownerId],
  );

  const images = useMemo(
    () =>
      [...(listing?.images ?? [])]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(i => i.url),
    [listing?.images],
  );

  if (detail.loading) return <LoadingView />;
  if (!listing) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
        <ErrorView message={detail.error ?? undefined} onRetry={detail.reload} />
      </View>
    );
  }

  const isRent = listing.listingType === 'RENT';
  const canDeposit = isRent && listing.status === 'AVAILABLE';
  const amenities = AMENITIES.filter(a => listing.amenities.includes(a.code));
  const ownerPhone = owner.data?.phone;

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        className="bg-card"
        contentContainerClassName="bg-background"
      >
        <View style={{ height: HERO_HEIGHT }}>
          {images.length ? (
            <FlatList
              data={images}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(uri, i) => `${i}-${uri}`}
              onMomentumScrollEnd={e =>
                setImageIndex(Math.round(e.nativeEvent.contentOffset.x / width))
              }
              renderItem={({ item, index }) => (
                <Pressable
                  onPress={() =>
                    navigation.navigate('ImageGallery', { images, index })
                  }
                >
                  <ListingImage uri={item} style={{ width, height: HERO_HEIGHT }} />
                </Pressable>
              )}
            />
          ) : (
            <ListingImage uri={null} style={{ width, height: HERO_HEIGHT }} iconSize={48} />
          )}

          <View
            style={{ top: insets.top + 8 }}
            className="absolute flex-row justify-between left-5 right-5"
          >
            <Pressable
              onPress={navigation.goBack}
              className="items-center justify-center w-12 h-12 rounded-full bg-card/90"
            >
              <ChevronLeft size={22} color={COLORS.foreground} />
            </Pressable>
            <FavoriteButton
              listing={toSummary(listing)}
              size={20}
              className="w-12 h-12 bg-card/90"
            />
          </View>

          <View className="absolute flex-row justify-center gap-2 bottom-10 left-5 right-5">
            <Stat icon={Images} label={`${images.length ? imageIndex + 1 : 0}/${images.length}`} />
            <Stat icon={Ruler} label={formatArea(listing.areaM2)} />
            <Stat icon={ShieldCheck} label={STATUS_LABEL[listing.status]} />
          </View>
        </View>

        <Animated.View
          entering={FadeInDown.duration(450)}
          style={{ paddingBottom: 190 + insets.bottom }}
          className="gap-6 px-5 pt-6 -mt-6 bg-card rounded-t-[32px]"
        >
          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2 px-3.5 py-2 rounded-full bg-background">
                <House size={16} color={COLORS.foreground} />
                <Text className="text-sm text-foreground font-jakarta-semibold">
                  {PROPERTY_TYPE_LABEL[listing.propertyType]}
                </Text>
              </View>
              <TypeBadge type={listing.listingType} />
            </View>
            <Text className="text-2xl text-foreground font-jakarta-bold">
              {listing.title}
            </Text>
            <View className="flex-row items-start gap-2">
              <MapPin size={18} color={COLORS.mutedForeground} />
              <Text className="flex-1 text-sm leading-5 text-muted-foreground font-jakarta">
                {[listing.address, listing.district, listing.city]
                  .filter(Boolean)
                  .join(', ')}
              </Text>
            </View>
          </View>

          <View className="gap-3">
            <Text className="text-lg text-foreground font-jakarta-bold">Thông tin</Text>
            <View className="flex-row gap-3">
              <Feature
                icon={BedDouble}
                label={listing.bedrooms != null ? `${listing.bedrooms} phòng ngủ` : 'Phòng ngủ —'}
              />
              <Feature
                icon={Bath}
                label={listing.bathrooms != null ? `${listing.bathrooms} phòng tắm` : 'Phòng tắm —'}
              />
              <Feature icon={Ruler} label={formatArea(listing.areaM2)} />
            </View>
          </View>

          <View className="gap-3">
            <Text className="text-lg text-foreground font-jakarta-bold">Tiện ích</Text>
            {amenities.length ? (
              <View className="flex-row flex-wrap gap-2">
                {amenities.map(({ code, label, icon: Icon }) => (
                  <View
                    key={code}
                    className="flex-row items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-foreground"
                  >
                    <Icon size={16} color={COLORS.background} />
                    <Text className="text-sm text-primary-foreground font-jakarta-medium">
                      {label}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text className="text-sm text-muted-foreground font-jakarta">
                Chủ nhà chưa cập nhật tiện ích.
              </Text>
            )}
          </View>

          {listing.description ? (
            <View className="gap-2">
              <Text className="text-lg text-foreground font-jakarta-bold">Mô tả</Text>
              <View>
                <Text
                  onTextLayout={e => setDescLong(e.nativeEvent.lines.length > DESC_LINES)}
                  className="absolute left-0 right-0 text-sm leading-6 opacity-0 font-jakarta"
                  aria-hidden
                >
                  {listing.description}
                </Text>
                <Text
                  numberOfLines={expanded ? undefined : DESC_LINES}
                  className="text-sm leading-6 text-muted-foreground font-jakarta"
                >
                  {listing.description}
                </Text>
              </View>
              {descLong ? (
                <Pressable onPress={() => setExpanded(v => !v)} hitSlop={6}>
                  <Text className="text-sm text-foreground font-jakarta-semibold">
                    {expanded ? 'Thu gọn' : 'Xem thêm'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {isRent && listing.depositAmountVnd ? (
            <View className="flex-row items-center justify-between px-4 py-3.5 rounded-2xl bg-background">
              <Text className="text-sm text-muted-foreground font-jakarta">
                Tiền đặt cọc
              </Text>
              <Text className="text-base text-foreground font-jakarta-bold">
                {formatVndFull(listing.depositAmountVnd)}
              </Text>
            </View>
          ) : null}

          <MiniMap
            lat={listing.lat}
            lng={listing.lng}
            address={[listing.address, listing.district, listing.city].filter(Boolean).join(', ')}
          />

          {owner.data ? (
            <View className="flex-row items-center gap-3 p-3 rounded-3xl bg-background">
              <View className="items-center justify-center w-12 h-12 rounded-full bg-foreground">
                <Text className="text-base text-primary-foreground font-jakarta-bold">
                  {owner.data.fullName.trim().charAt(0).toUpperCase()}
                </Text>
              </View>
              <View className="flex-1">
                <Text numberOfLines={1} className="text-base text-foreground font-jakarta-bold">
                  {owner.data.fullName}
                </Text>
                <Text className="text-xs text-muted-foreground font-jakarta">
                  Chủ nhà · tham gia {new Date(owner.data.createdAt).getFullYear()}
                </Text>
                {ownerPhone ? (
                  <Pressable onPress={() => call(ownerPhone)} hitSlop={6} className="flex-row items-center gap-1 mt-1">
                    <Phone size={12} color={COLORS.foreground} />
                    <Text className="text-sm text-foreground font-jakarta-semibold">{ownerPhone}</Text>
                  </Pressable>
                ) : (
                  <Text className="mt-1 text-xs text-muted-foreground font-jakarta">Chủ trọ chưa cập nhật SĐT</Text>
                )}
              </View>
              <ChatWithOwnerButton
                ownerId={listing.ownerId}
                listingId={listing.id}
                listingTitle={listing.title}
              />
              {ownerPhone ? (
                <Pressable
                  onPress={() => call(ownerPhone)}
                  className="items-center justify-center w-11 h-11 rounded-full bg-foreground"
                >
                  <Phone size={18} color={COLORS.background} />
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </Animated.View>
      </ScrollView>

      <View
        style={{ paddingBottom: insets.bottom + 12 }}
        className="absolute bottom-0 left-0 right-0 gap-3 px-5 pt-4 border-t bg-card border-border rounded-t-3xl"
      >
        <View className="flex-row items-baseline justify-between">
          <Text className="text-xs text-muted-foreground font-jakarta">
            {isRent ? 'Giá thuê' : 'Giá bán'}
          </Text>
          <Text numberOfLines={1} className="text-2xl text-foreground font-jakarta-bold">
            {formatPriceShort(listing.priceVnd)}
            {isRent ? (
              <Text className="text-sm text-muted-foreground font-jakarta">/tháng</Text>
            ) : null}
          </Text>
        </View>
        <View className="flex-row gap-3">
          <BookViewingButton
            listingId={listing.id}
            listingStatus={listing.status}
            onListingChanged={detail.setData}
          />
          <View className="flex-1">
            {isRent && myHold.data ? (
              <PrimaryButton
                title="Tiếp tục thanh toán"
                onPress={() =>
                  myHold.data && navigation.navigate('PaymentQR', { depositId: myHold.data.id })
                }
              />
            ) : isRent ? (
              <PrimaryButton
                title={canDeposit ? 'Đặt cọc' : STATUS_LABEL[listing.status]}
                disabled={!canDeposit}
                onPress={() =>
                  navigation.navigate('DepositConfirmation', { propertyId: listing.id })
                }
              />
            ) : (
              <PrimaryButton
                title="Gọi chủ nhà"
                disabled={!ownerPhone}
                onPress={() => ownerPhone && call(ownerPhone)}
              />
            )}
          </View>
        </View>
        <ViewingClosedNote listingStatus={listing.status} />
      </View>
    </View>
  );
};

export default PropertyDetailScreen;
