import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Minus, Plus } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { regionOf } from '../../../shared/geo/adminBoundaries';
import { PICKER_MAP_HTML } from './pickerMapHtml';

type LatLng = { lat: number; lng: number };

type MapWebViewProps = {
  ref?: React.Ref<WebView>;
  source: { html: string };
  originWhitelist: string[];
  onMessage: (e: WebViewMessageEvent) => void;
  nestedScrollEnabled?: boolean;
  style?: object;
};

const MapWebView: React.ComponentType<MapWebViewProps> | null = (() => {
  try {
    return require('react-native-webview').WebView;
  } catch {
    return null;
  }
})();

interface PickerMapProps {
  cityName?: string;
  districtName?: string;
  pin: LatLng | null;
  onPick: (pos: LatLng) => void;
}

const PickerMap = ({ cityName, districtName, pin, onPick }: PickerMapProps) => {
  const webRef = useRef<WebView>(null);
  const ready = useRef(false);
  const latest = useRef({ cityName, districtName, pin });
  latest.current = { cityName, districtName, pin };

  const run = (js: string) => webRef.current?.injectJavaScript(`${js} true;`);
  const pinJs = (p: LatLng | null) => (p ? ` window.setPin(${p.lat}, ${p.lng});` : '');
  const regionJs = (city?: string, district?: string) => {
    const { region, city: cityRings } = regionOf(city, district);
    return `window.setRegion(${JSON.stringify(region)}, ${JSON.stringify(cityRings)});`;
  };

  useEffect(() => {
    if (ready.current) run(regionJs(cityName, districtName) + pinJs(latest.current.pin));
  }, [cityName, districtName]);

  useEffect(() => {
    if (ready.current) run(pinJs(pin));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin?.lat, pin?.lng]);

  const onMessage = (e: WebViewMessageEvent) => {
    const msg = JSON.parse(e.nativeEvent.data) as { type: string; lat?: number; lng?: number };
    if (msg.type === 'ready') {
      ready.current = true;
      const cur = latest.current;
      run(regionJs(cur.cityName, cur.districtName) + pinJs(cur.pin));
    }
    if (msg.type === 'pick' && msg.lat != null && msg.lng != null) onPick({ lat: msg.lat, lng: msg.lng });
  };

  if (!MapWebView) {
    return (
      <View className="items-center justify-center flex-1">
        <Text className="text-sm text-muted-foreground font-jakarta">Không mở được bản đồ</Text>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <MapWebView
        ref={webRef}
        source={{ html: PICKER_MAP_HTML }}
        originWhitelist={['*']}
        onMessage={onMessage}
        nestedScrollEnabled
        style={styles.map}
      />
      <View className="absolute gap-2 right-3 top-3">
        <Pressable
          onPress={() => run('map.zoomIn();')}
          accessibilityLabel="Phóng to"
          className="items-center justify-center w-10 h-10 rounded-full bg-card active:bg-secondary"
          style={styles.shadow}
        >
          <Plus size={18} color={COLORS.foreground} />
        </Pressable>
        <Pressable
          onPress={() => run('map.zoomOut();')}
          accessibilityLabel="Thu nhỏ"
          className="items-center justify-center w-10 h-10 rounded-full bg-card active:bg-secondary"
          style={styles.shadow}
        >
          <Minus size={18} color={COLORS.foreground} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  map: { backgroundColor: COLORS.background },
  shadow: { boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.15)' },
});

export default PickerMap;
