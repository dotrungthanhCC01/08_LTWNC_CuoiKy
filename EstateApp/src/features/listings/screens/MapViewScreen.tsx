import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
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
import { MapPinOff, RotateCw } from 'lucide-react-native';
import { EmptyState } from '../../../shared/components/StateViews';
import { useAsync } from '../../../shared/hooks/useAsync';
import { COLORS } from '../../../shared/theme/colors';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { ClientNavProp } from '../../../navigation/types';
import { listingsApi } from '../api/listings.api';
import Chip from '../components/Chip';
import ListingCard from '../components/ListingCard';
import { MAP_HTML } from '../components/mapHtml';
import { ListingSummary, ListingType, PropertyType } from '../types/listing.types';
import { LISTING_TYPE_LABEL, PROPERTY_TYPE_LABEL } from '../utils/listingLabels';

// Kiểu props của react-native-webview lệch với React Native 0.87 (TS suy ra never)
// → khai báo lại đúng các props đang dùng
type MapWebViewProps = {
  ref?: React.Ref<WebView>;
  source: { html: string };
  originWhitelist: string[];
  onMessage: (e: WebViewMessageEvent) => void;
  style?: StyleProp<ViewStyle>;
};
// Nạp thư viện bản đồ an toàn: app chưa build lại sau khi cài react-native-webview
// thì thiếu phần native → hiện thông báo thay vì làm lỗi cả tab
const MapWebView: React.ComponentType<MapWebViewProps> | null = (() => {
  try {
    return require('react-native-webview').WebView;
  } catch {
    return null;
  }
})();

// BE trả tối đa 50 tin/trang → gom vài trang để bản đồ đủ dày
const MAX_PAGES = 4;

// Nhãn giá ngắn trên ghim: "3,5tr" · "2,1 tỷ"
const shortPrice = (vnd: number) => {
  const f = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  if (vnd >= 1_000_000_000) return `${f(vnd / 1_000_000_000)} tỷ`;
  if (vnd >= 1_000_000) return `${f(vnd / 1_000_000)}tr`;
  return `${f(vnd / 1_000)}k`;
};

// Tab "Bản đồ": ghim giá các tin trên bản đồ, bấm ghim hiện thẻ tin ở dưới
const MapViewScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const insets = useSafeAreaInsets();
  const webRef = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const [listingType, setListingType] = useState<ListingType | undefined>();
  const [propertyType, setPropertyType] = useState<PropertyType | undefined>();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const data = useAsync(async () => {
    const all: ListingSummary[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const res = await listingsApi.search({ listingType, page, pageSize: 50 });
      all.push(...res.items);
      if (page >= res.totalPages) break;
    }
    return all;
  }, [listingType]);

  // Loại BĐS lọc tại app (BE chưa có tham số)
  const items = useMemo(
    () =>
      (data.data ?? []).filter(l => !propertyType || l.propertyType === propertyType),
    [data.data, propertyType],
  );
  const selected = items.find(l => l.id === selectedId);

  // Gửi danh sách ghim sang bản đồ mỗi khi dữ liệu đổi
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

      {/* Bộ lọc nổi trên bản đồ */}
      <SafeAreaView edges={['top']} className="absolute top-0 left-0 right-0">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2 px-5 pt-2"
        >
          <Chip
            label="Tất cả"
            active={!listingType && !propertyType}
            onPress={() => {
              setListingType(undefined);
              setPropertyType(undefined);
            }}
          />
          {(['RENT', 'SALE'] as const).map(t => (
            <Chip
              key={t}
              label={LISTING_TYPE_LABEL[t]}
              active={listingType === t}
              onPress={() => setListingType(listingType === t ? undefined : t)}
            />
          ))}
          {(['ROOM', 'APARTMENT', 'HOUSE'] as const).map(t => (
            <Chip
              key={t}
              label={PROPERTY_TYPE_LABEL[t]}
              active={propertyType === t}
              onPress={() => setPropertyType(propertyType === t ? undefined : t)}
            />
          ))}
        </ScrollView>
        <View className="flex-row items-center self-start gap-2 px-4 py-2 mt-3 ml-5 rounded-full bg-card">
          {data.loading ? (
            <ActivityIndicator size="small" color={COLORS.foreground} />
          ) : null}
          <Text className="text-xs text-foreground font-jakarta-semibold">
            {data.error ? data.error : `${items.length} tin trên bản đồ`}
          </Text>
          {data.error ? (
            <Pressable onPress={data.reload} hitSlop={8}>
              <RotateCw size={14} color={COLORS.foreground} />
            </Pressable>
          ) : null}
        </View>
      </SafeAreaView>

      {/* Thẻ tin đang chọn */}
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
