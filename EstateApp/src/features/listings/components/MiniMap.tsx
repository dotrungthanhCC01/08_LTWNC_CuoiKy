import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { MapPin } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';

type WebViewProps = {
  source: { html: string };
  originWhitelist: string[];
  scrollEnabled?: boolean;
  style?: StyleProp<ViewStyle>;
};
const WebView: React.ComponentType<WebViewProps> | null = (() => {
  try {
    return require('react-native-webview').WebView;
  } catch {
    return null;
  }
})();

const html = (lat: number, lng: number) => `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { margin: 0; height: 100%; width: 100%; background: ${COLORS.background}; }
  .pin { width: 22px; height: 22px; border-radius: 50%; background: ${COLORS.foreground};
         border: 4px solid #fff; box-shadow: 0 4px 12px rgba(0,0,0,.3); transform: translate(-50%, -50%); }
</style></head><body><div id="map"></div><script>
  var map = L.map('map', { zoomControl: false, attributionControl: false, dragging: false,
    touchZoom: false, doubleClickZoom: false, scrollWheelZoom: false, boxZoom: false, keyboard: false, tap: false })
    .setView([${lat}, ${lng}], 15);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 }).addTo(map);
  L.marker([${lat}, ${lng}], { icon: L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [0, 0] }) }).addTo(map);
</script></body></html>`;

interface MiniMapProps {
  lat: number;
  lng: number;
  address: string;
}

const MiniMap = ({ lat, lng, address }: MiniMapProps) => {
  return (
    <View className="gap-3">
      <Text className="text-lg text-foreground font-jakarta-bold">Vị trí</Text>
      <View className="flex-row items-start gap-2">
        <MapPin size={16} color={COLORS.mutedForeground} style={styles.pinIcon} />
        <Text className="flex-1 text-sm leading-6 text-muted-foreground font-jakarta">{address}</Text>
      </View>
      {WebView ? (
        <View className="overflow-hidden h-44 rounded-3xl bg-background">
          <View pointerEvents="none" className="flex-1">
            <WebView source={{ html: html(lat, lng) }} originWhitelist={['*']} scrollEnabled={false} style={styles.web} />
          </View>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  pinIcon: { marginTop: 3 },
  web: { flex: 1 },
});

export default MiniMap;
