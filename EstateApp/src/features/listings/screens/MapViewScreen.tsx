import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { WebView, WebViewMessageEvent } from 'react-native-webview';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import {
  MapPinOff,
  Minus,
  Plus,
  RotateCw,
} from 'lucide-react-native';
import { EmptyState } from '../../../shared/components/StateViews';
import { useAsync } from '../../../shared/hooks/useAsync';
import { FilterButton } from '../components/FilterButton';
import { COLORS } from '../../../shared/theme/colors';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { ClientNavProp } from '../../../navigation/types';
import { listingsApi } from '../api/listings.api';
import FilterSheet, { countActiveFilters } from '../components/FilterSheet';
import ListingCard from '../components/ListingCard';
import { MAP_HTML } from '../components/mapHtml';
import { regionOf } from '../../../shared/geo/adminBoundaries';
import { ListingFilters, ListingSummary } from '../types/listing.types';

type MapWebViewProps = {
  ref?: React.Ref<WebView>;
  source: { html: string };
  originWhitelist: string[];
  onMessage: (e: WebViewMessageEvent) => void;
  style?: StyleProp<ViewStyle>;
};
const MapWebView: React.ComponentType<MapWebViewProps> | null = (() => {
  try {
    return require('react-native-webview').WebView;
  } catch {
    return null;
  }
})();

const MAX_PAGES = 4;

const shortPrice = (vnd: number) => {
  const f = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  if (vnd >= 1_000_000_000) return `${f(vnd / 1_000_000_000)} tỷ`;
  if (vnd >= 1_000_000) return `${f(vnd / 1_000_000)}tr`;
  return `${f(vnd / 1_000)}k`;
};

const MapViewScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const insets = useSafeAreaInsets();
  const webRef = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filters, setFilters] = useState<ListingFilters>({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const activeCount = countActiveFilters(filters);
  const { propertyType } = filters;
  const serverKey = JSON.stringify({
    ...filters,
    keyword: undefined,
    propertyType: undefined,
  });

  const cities = useAsync(() => listingsApi.cities(), []);
  const districts = useAsync(
    () =>
      filters.cityId ? listingsApi.districts(filters.cityId) : Promise.resolve([]),
    [filters.cityId],
  );
  const cityName = cities.data?.find(c => c.id === filters.cityId)?.name;
  const districtName = districts.data?.find(d => d.id === filters.districtId)?.name;

  const data = useAsync(async () => {
    const serverFilters = JSON.parse(serverKey) as ListingFilters;
    const all: ListingSummary[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const res = await listingsApi.search({ ...serverFilters, page, pageSize: 50 });
      all.push(...res.items);
      if (page >= res.totalPages) break;
    }
    return all;
  }, [serverKey]);

  useEffect(() => {
    if (!ready) return;
    const { region, city } = regionOf(cityName, districtName);
    webRef.current?.injectJavaScript(
      `window.setRegion(${JSON.stringify(region)}, ${JSON.stringify(city)}); true;`,
    );
  }, [ready, cityName, districtName]);

  const items = useMemo(
    () =>
      (data.data ?? []).filter(l => !propertyType || l.propertyType === propertyType),
    [data.data, propertyType],
  );
  const selected = items.find(l => l.id === selectedId);

  useEffect(() => {
    if (!ready) return;
    const pins = items.map(l => ({
      id: l.id,
      lat: l.lat,
      lng: l.lng,
      label: shortPrice(l.priceVnd),
    }));
    webRef.current?.injectJavaScript(`window.setListings(${JSON.stringify(pins)}); true;`);
    setSelectedId(null);
  }, [ready, items]);

  const onMessage = (e: WebViewMessageEvent) => {
    const msg = JSON.parse(e.nativeEvent.data) as { type: string; id?: string | null };
    if (msg.type === 'ready') setReady(true);
    if (msg.type === 'select') setSelectedId(msg.id ?? null);
  };

  const tabSpace = getTabBarSpace(insets.bottom);

  const zoom = (dir: 'In' | 'Out') =>
    webRef.current?.injectJavaScript(`map.zoom${dir}(); true;`);

  if (!MapWebView) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
        <EmptyState
          icon={MapPinOff}
          title="Bản đồ chưa sẵn sàng"
          description="App cần được build lại để có thư viện bản đồ: chạy npm run android."
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <MapWebView
        ref={webRef}
        source={{ html: MAP_HTML }}
        originWhitelist={['*']}
        onMessage={onMessage}
        style={{ backgroundColor: COLORS.background }}
      />

      <SafeAreaView edges={['top']} className="absolute top-0 left-0 right-0">
        <View className="flex-row items-center gap-2 px-5 pt-2">
          <FilterButton
            label="Bộ lọc"
            onPress={() => setSheetOpen(true)}
            count={activeCount}
          />
          <View className="flex-row items-center gap-2 px-4 py-2.5 rounded-full bg-card">
            {data.loading ? (
              <ActivityIndicator size="small" color={COLORS.foreground} />
            ) : null}
            <Text className="text-xs text-foreground font-jakarta-semibold">
              {data.error ? data.error : `${items.length} tin`}
            </Text>
            {data.error ? (
              <Pressable onPress={data.reload} hitSlop={8}>
                <RotateCw size={14} color={COLORS.foreground} />
              </Pressable>
            ) : null}
          </View>
        </View>
      </SafeAreaView>

      <FilterSheet
        visible={sheetOpen}
        value={filters}
        onClose={() => setSheetOpen(false)}
        onApply={next => {
          setFilters(next);
          setSheetOpen(false);
        }}
      />

      <View className="absolute right-5 top-1/2 -mt-12 overflow-hidden rounded-full bg-card border border-border">
        <Pressable
          onPress={() => zoom('In')}
          className="items-center justify-center w-12 h-12 active:bg-secondary"
        >
          <Plus size={20} color={COLORS.foreground} />
        </Pressable>
        <View className="h-px mx-2 bg-border" />
        <Pressable
          onPress={() => zoom('Out')}
          className="items-center justify-center w-12 h-12 active:bg-secondary"
        >
          <Minus size={20} color={COLORS.foreground} />
        </Pressable>
      </View>

      {selected ? (
        <Animated.View
          key={selected.id}
          entering={FadeInDown.duration(300)}
          exiting={FadeOutDown.duration(200)}
          style={{ bottom: tabSpace }}
          className="absolute items-center left-0 right-0"
        >
          <ListingCard
            listing={selected}
            width={330}
            onPress={() =>
              navigation.navigate('PropertyDetail', {
                id: selected.id,
                title: selected.title,
              })
            }
          />
        </Animated.View>
      ) : null}
    </View>
  );
};

export default MapViewScreen;
