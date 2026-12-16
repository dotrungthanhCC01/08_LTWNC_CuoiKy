import React, { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import type { WebView, WebViewMessageEvent } from 'react-native-webview';
import { MapPin, X } from 'lucide-react-native';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { COLORS } from '../../../shared/theme/colors';
import { regionOf } from '../../../shared/geo/adminBoundaries';
import { PICKER_MAP_HTML } from './pickerMapHtml';

type MapWebViewProps = {
  ref?: React.Ref<WebView>;
  source: { html: string };
  originWhitelist: string[];
  onMessage: (e: WebViewMessageEvent) => void;
  style?: object;
};

// WebView là module native: nạp lười như MapViewScreen để Jest (không có native) vẫn chạy
const MapWebView: React.ComponentType<MapWebViewProps> | null = (() => {
  try {
    return require('react-native-webview').WebView;
  } catch {
    return null;
  }
})();

interface LocationPickerModalProps {
  visible: boolean;
  initial: { lat: number; lng: number } | null;
  // Tỉnh / quận đã chọn ở form → bản đồ khoanh đúng vùng đó (giống web)
  cityName?: string;
  districtName?: string;
  onClose: () => void;
  onPick: (pos: { lat: number; lng: number }) => void;
}

// Chọn vị trí tin trên bản đồ (BE bắt buộc lat, lng). Bản đồ mở sẵn ở quận đã chọn (khoanh viền),
// bấm vào đúng chỗ căn nhà để đặt ghim rồi "Dùng vị trí này".
const LocationPickerModal = ({
  visible,
  initial,
  cityName,
  districtName,
  onClose,
  onPick,
}: LocationPickerModalProps) => {
  const insets = useSafeAreaInsets();
  const webRef = useRef<WebView>(null);
  const [pos, setPos] = useState(initial);

  const onMessage = (e: WebViewMessageEvent) => {
    const msg = JSON.parse(e.nativeEvent.data) as {
      type: string;
      lat?: number;
      lng?: number;
    };
    if (msg.type === 'ready') {
      const { region, city } = regionOf(cityName, districtName);
      // Khoanh vùng trước (thu phóng vừa khít), rồi mới đặt ghim cũ
      webRef.current?.injectJavaScript(
        `window.setRegion(${JSON.stringify(region)}, ${JSON.stringify(city)});${
          initial ? ` window.setPin(${initial.lat}, ${initial.lng});` : ''
        } true;`,
      );
    }
    if (msg.type === 'pick' && msg.lat != null && msg.lng != null)
      setPos({ lat: msg.lat, lng: msg.lng });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <View className="flex-row items-center gap-3 px-5 py-2">
          <Pressable
            onPress={onClose}
            hitSlop={8}
            accessibilityLabel="Đóng"
            className="items-center justify-center w-10 h-10 rounded-full bg-card"
          >
            <X size={20} color={COLORS.foreground} />
          </Pressable>
          <View className="flex-1">
            <Text className="text-xl text-foreground font-jakarta-bold">
              Vị trí trên bản đồ
            </Text>
            <Text className="text-xs text-muted-foreground font-jakarta">
              {districtName
                ? `${districtName}, ${cityName} · bấm vào đúng chỗ căn nhà để đặt ghim`
                : 'Bấm vào đúng chỗ căn nhà để đặt ghim'}
            </Text>
          </View>
        </View>

        <View className="flex-1 mx-5 overflow-hidden rounded-[28px] bg-secondary">
          {MapWebView ? (
            <MapWebView
              ref={webRef}
              source={{ html: PICKER_MAP_HTML }}
              originWhitelist={['*']}
              onMessage={onMessage}
              style={styles.map}
            />
          ) : (
            <View className="items-center justify-center flex-1">
              <Text className="text-sm text-muted-foreground font-jakarta">
                Không mở được bản đồ
              </Text>
            </View>
          )}
        </View>

        <View
          className="gap-3 px-5 pt-4"
          style={{ paddingBottom: insets.bottom + 16 }}
        >
          <View className="flex-row items-center gap-2">
            <MapPin size={16} color={COLORS.mutedForeground} />
            <Text className="text-sm text-muted-foreground font-jakarta">
              {pos
                ? `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`
                : 'Chưa chọn vị trí'}
            </Text>
          </View>
          <PrimaryButton
            title="Dùng vị trí này"
            disabled={!pos}
            onPress={() => {
              if (pos) onPick(pos);
              onClose();
            }}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  map: { backgroundColor: COLORS.background },
});

export default LocationPickerModal;
