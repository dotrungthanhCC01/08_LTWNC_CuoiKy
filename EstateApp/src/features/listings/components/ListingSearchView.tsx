import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, Search, SearchX, SlidersHorizontal, X } from 'lucide-react-native';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { ClientNavProp } from '../../../navigation/types';
import { useListingSearch } from '../hooks/useListingSearch';
import { ListingFilters, SearchSort } from '../types/listing.types';
import {
  LISTING_TYPE_LABEL,
  PROPERTY_TYPE_LABEL,
  SORT_LABEL,
} from '../utils/listingLabels';
import Chip from './Chip';
import FilterSheet, { countActiveFilters } from './FilterSheet';
import MasonryGrid from './MasonryGrid';

interface ListingSearchViewProps {
  title?: string;
  initialFilters?: ListingFilters;
  // true: màn nằm trong tab (chừa chỗ thanh tab, không có nút quay lại)
  inTab?: boolean;
  autoFocus?: boolean;
  openFilter?: boolean;
}

const SORTS = Object.keys(SORT_LABEL) as Exclude<SearchSort, 'distance'>[];

// Màn tìm kiếm dùng chung cho tab "Tìm kiếm" và màn "Danh sách" (mở từ trang chủ)
const ListingSearchView = ({
  title = 'Bất động sản',
  initialFilters,
  inTab,
  autoFocus,
  openFilter,
}: ListingSearchViewProps) => {
  const navigation = useNavigation<ClientNavProp>();
  const insets = useSafeAreaInsets();
  const [filters, setFilters] = useState<ListingFilters>(
    initialFilters ?? { sort: 'newest' },
  );
  const [keyword, setKeyword] = useState(initialFilters?.keyword ?? '');
  const [sheetOpen, setSheetOpen] = useState(!!openFilter);
  const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Gõ xong 300ms mới lọc, tránh giật khi gõ nhanh
  useEffect(() => {
    clearTimeout(debounce.current);
    debounce.current = setTimeout(
      () => setFilters(f => ({ ...f, keyword: keyword || undefined })),
      300,
    );
    return () => clearTimeout(debounce.current);
  }, [keyword]);

  const search = useListingSearch(filters, 20);
  const set = (patch: Partial<ListingFilters>) =>
    setFilters(f => ({ ...f, ...patch }));

  const sort = (filters.sort ?? 'newest') as Exclude<SearchSort, 'distance'>;
  const nextSort = () =>
    set({ sort: SORTS[(SORTS.indexOf(sort) + 1) % SORTS.length] });
  const activeCount = countActiveFilters(filters);

  // Gần chạm đáy → tải trang kế
  const onScroll = ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (e.layoutMeasurement.height + e.contentOffset.y > e.contentSize.height - 400) {
      search.loadMore();
    }
  };

  const openDetail = (id: string, name: string) =>
    navigation.navigate('PropertyDetail', { id, title: name });

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      {/* Thanh tiêu đề */}
      <View className="flex-row items-center justify-between px-5 py-2">
        {inTab ? (
          <View className="w-11" />
        ) : (
          <Pressable
            onPress={navigation.goBack}
            hitSlop={8}
            className="items-center justify-center rounded-full w-11 h-11 bg-card"
          >
            <ChevronLeft size={22} color={COLORS.foreground} />
          </Pressable>
        )}
        <Text className="text-lg text-foreground font-jakarta-bold">{title}</Text>
        <Pressable
          onPress={() => setSheetOpen(true)}
          hitSlop={8}
          className="items-center justify-center rounded-full w-11 h-11 bg-card"
        >
          <SlidersHorizontal size={20} color={COLORS.foreground} />
          {activeCount > 0 ? (
            <View className="absolute items-center justify-center w-5 h-5 rounded-full -top-1 -right-1 bg-foreground">
              <Text className="text-[10px] text-primary-foreground font-jakarta-bold">
                {activeCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {/* Ô tìm kiếm */}
      <View className="flex-row items-center gap-2 px-5 mx-5 mt-2 rounded-full bg-card">
        <Search size={20} color={COLORS.mutedForeground} />
        <TextInput
          value={keyword}
          onChangeText={setKeyword}
          autoFocus={autoFocus}
          placeholder="Tìm theo tên, địa chỉ, quận..."
          placeholderTextColor={COLORS.placeholder}
          returnKeyType="search"
          className="flex-1 py-3.5 text-base text-foreground font-jakarta"
        />
        {keyword ? (
          <Pressable onPress={() => setKeyword('')} hitSlop={8}>
            <X size={18} color={COLORS.mutedForeground} />
          </Pressable>
        ) : null}
      </View>

      {/* Chip nhanh: nhu cầu, loại BĐS, sắp xếp */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-grow-0 mt-4"
        contentContainerClassName="gap-2 px-5"
      >
        <Chip
          label="Tất cả"
          active={!filters.listingType && !filters.propertyType}
          onPress={() => set({ listingType: undefined, propertyType: undefined })}
        />
        {(['RENT', 'SALE'] as const).map(t => (
          <Chip
            key={t}
            label={LISTING_TYPE_LABEL[t]}
            active={filters.listingType === t}
            onPress={() =>
              set({
                listingType: filters.listingType === t ? undefined : t,
                minPrice: undefined,
                maxPrice: undefined,
              })
            }
          />
        ))}
        {(['ROOM', 'APARTMENT', 'HOUSE'] as const).map(t => (
          <Chip
            key={t}
            label={PROPERTY_TYPE_LABEL[t]}
            active={filters.propertyType === t}
            onPress={() =>
              set({ propertyType: filters.propertyType === t ? undefined : t })
            }
          />
        ))}
        <Chip label={SORT_LABEL[sort]} dropdown onPress={nextSort} />
      </ScrollView>

      {search.loading ? (
        <LoadingView text="Đang tìm..." />
      ) : search.error && search.items.length === 0 ? (
        <ErrorView message={search.error} onRetry={search.reload} />
      ) : (
        <ScrollView
          className="flex-1 mt-3"
          contentContainerStyle={[
            styles.content,
            {
              paddingBottom: inTab
                ? getTabBarSpace(insets.bottom)
                : insets.bottom + 24,
            },
          ]}
          onScroll={onScroll}
          scrollEventThrottle={200}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={search.refreshing}
              onRefresh={search.refresh}
              tintColor={COLORS.foreground}
            />
          }
        >
          <Text className="mb-3 text-sm text-muted-foreground font-jakarta">
            {filters.keyword || filters.propertyType
              ? `${search.items.length} kết quả phù hợp`
              : `${search.total} tin đăng`}
          </Text>
          {search.items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Không tìm thấy tin phù hợp"
              description="Thử bỏ bớt bộ lọc hoặc đổi từ khoá."
              actionLabel={activeCount > 0 ? 'Xoá bộ lọc' : undefined}
              onAction={() => {
                setKeyword('');
                setFilters({ sort: filters.sort });
              }}
            />
          ) : (
            <MasonryGrid
              items={search.items}
              onPressItem={item => openDetail(item.id, item.title)}
            />
          )}
          {search.loadingMore ? (
            <ActivityIndicator className="mt-6" color={COLORS.foreground} />
          ) : null}
        </ScrollView>
      )}

      <FilterSheet
        visible={sheetOpen}
        value={filters}
        onClose={() => setSheetOpen(false)}
        onApply={setFilters}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8 },
});

export default ListingSearchView;
