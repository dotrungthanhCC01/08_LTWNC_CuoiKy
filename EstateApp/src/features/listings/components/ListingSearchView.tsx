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
import { ChevronLeft, Search, SearchX, X } from 'lucide-react-native';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '../../../shared/components/StateViews';
import { FilterButton } from './FilterButton';
import { COLORS } from '../../../shared/theme/colors';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { ClientNavProp } from '../../../navigation/types';
import { useListingSearch } from '../hooks/useListingSearch';
import { ListingFilters, SearchSort } from '../types/listing.types';
import {
  SORT_LABEL,
} from '../utils/listingLabels';
import Chip from './Chip';
import FilterSheet, { countActiveFilters } from './FilterSheet';
import MasonryGrid from './MasonryGrid';

interface ListingSearchViewProps {
  title?: string;
  initialFilters?: ListingFilters;
  inTab?: boolean;
  autoFocus?: boolean;
  openFilter?: boolean;
}

const SORTS = Object.keys(SORT_LABEL) as Exclude<SearchSort, 'distance'>[];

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

  const onScroll = ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (e.layoutMeasurement.height + e.contentOffset.y > e.contentSize.height - 400) {
      search.loadMore();
    }
  };

  const openDetail = (id: string, name: string) =>
    navigation.navigate('PropertyDetail', { id, title: name });

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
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
        <FilterButton onPress={() => setSheetOpen(true)} count={activeCount} />
      </View>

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
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-sm text-muted-foreground font-jakarta">
              {filters.keyword || filters.propertyType
                ? `${search.items.length} kết quả phù hợp`
                : `${search.total} tin đăng`}
            </Text>
            <Chip label={SORT_LABEL[sort]} dropdown onPress={nextSort} />
          </View>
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
