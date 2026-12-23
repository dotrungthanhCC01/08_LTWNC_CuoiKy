import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Building2, MapPin, MessageSquareWarning } from 'lucide-react-native';
import StatusBadge from '../../../shared/components/StatusBadge';
import { EmptyState, ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { LandlordNavProp } from '../../../navigation/types';
import Chip from '../../listings/components/Chip';
import ListingImage from '../../listings/components/ListingImage';
import { formatListingPrice } from '../../listings/utils/listingLabels';
import NotificationBellButton from '../../notifications/components/NotificationBellButton';
import ReloadButton from '../../../shared/components/ReloadButton';
import { useMyListingStore } from '../store/useMyListingStore';
import { MyListing } from '../types/landlord.types';
import { APPROVAL_META, LISTING_STATUS_META } from '../utils/listingForm';

type Filter = 'ALL' | 'PENDING' | 'LIVE' | 'BUSY' | 'REJECTED' | 'HIDDEN';
const FILTERS: { key: Filter; label: string; match: (l: MyListing) => boolean }[] = [
  { key: 'ALL', label: 'Tất cả', match: () => true },
  { key: 'PENDING', label: 'Chờ duyệt', match: l => l.approvalStatus === 'PENDING_REVIEW' },
  {
    key: 'LIVE',
    label: 'Đang hiển thị',
    match: l => l.approvalStatus === 'APPROVED' && l.status === 'AVAILABLE',
  },
  {
    key: 'BUSY',
    label: 'Đã cọc / cho thuê',
    match: l => l.status === 'HELD' || l.status === 'DEPOSITED' || l.status === 'RENTED',
  },
  { key: 'REJECTED', label: 'Bị từ chối', match: l => l.approvalStatus === 'REJECTED' },
  { key: 'HIDDEN', label: 'Tạm ẩn', match: l => l.status === 'HIDDEN' },
];

const MyPropertiesScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const insets = useSafeAreaInsets();
  const { listings, loaded, loading, error, load } = useMyListingStore();
  const [filter, setFilter] = useState<Filter>('ALL');

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const current = FILTERS.find(f => f.key === filter)!;
  const list = useMemo(() => listings.filter(current.match), [listings, current]);

  const renderItem = ({ item: l }: { item: MyListing }) => (
    <Pressable
      onPress={() => navigation.navigate('PropertyManagementDetail', { id: l.id })}
      className="flex-row gap-3 p-3 border rounded-3xl bg-card border-border active:opacity-80"
    >
      <ListingImage uri={l.images[0]?.url} className="w-24 h-24 rounded-2xl" iconSize={22} />
      <View className="flex-1 gap-1.5">
        <Text numberOfLines={2} className="text-[15px] text-foreground font-jakarta-bold">
          {l.title}
        </Text>
        <Text className="text-sm text-foreground font-jakarta-semibold">{formatListingPrice(l)}</Text>
        <View className="flex-row items-center gap-1">
          <MapPin size={12} color={COLORS.mutedForeground} />
          <Text numberOfLines={1} className="flex-1 text-xs text-muted-foreground font-jakarta">
            {l.district}, {l.city}
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-1.5">
          <StatusBadge {...APPROVAL_META[l.approvalStatus]} />
          {l.approvalStatus === 'APPROVED' ? <StatusBadge {...LISTING_STATUS_META[l.status]} /> : null}
        </View>
        {l.approvalStatus === 'REJECTED' && l.rejectReason ? (
          <View className="flex-row items-start gap-1">
            <MessageSquareWarning size={12} color="#e11d48" />
            <Text numberOfLines={2} className="flex-1 text-xs text-rose-600 font-jakarta">
              {l.rejectReason}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center justify-between px-5 py-2">
        <View>
          <Text className="text-2xl text-foreground font-jakarta-bold">Tin đăng của tôi</Text>
          <Text className="text-xs text-muted-foreground font-jakarta">{listings.length} tin</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <ReloadButton onPress={load} loading={loaded && loading} />
          <NotificationBellButton />
        </View>
      </View>

      {!loaded && loading ? (
        <LoadingView />
      ) : !loaded && error ? (
        <ErrorView message={error} onRetry={load} />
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
                  key={f.key}
                  label={`${f.label} ${listings.filter(f.match).length}`}
                  active={filter === f.key}
                  onPress={() => setFilter(f.key)}
                />
              ))}
            </ScrollView>
          </View>
          <FlatList
            data={list}
            keyExtractor={l => l.id}
            renderItem={renderItem}
            contentContainerClassName="gap-3 px-5 pt-2 grow"
            contentContainerStyle={{ paddingBottom: getTabBarSpace(insets.bottom) }}
            refreshControl={
              <RefreshControl refreshing={loaded && loading} onRefresh={load} tintColor={COLORS.foreground} />
            }
            ListEmptyComponent={
              <EmptyState
                icon={Building2}
                title={filter === 'ALL' ? 'Bạn chưa có tin đăng' : 'Không có tin nào ở mục này'}
                description={
                  filter === 'ALL' ? 'Bấm nút "+" ở giữa thanh dưới để đăng tin đầu tiên.' : undefined
                }
                actionLabel={filter === 'ALL' ? 'Đăng tin' : undefined}
                onAction={() => navigation.navigate('CreateProperty')}
              />
            }
          />
        </>
      )}
    </SafeAreaView>
  );
};

export default MyPropertiesScreen;
