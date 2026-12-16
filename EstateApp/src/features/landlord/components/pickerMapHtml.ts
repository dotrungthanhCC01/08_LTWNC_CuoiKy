import { COLORS } from '../../../shared/theme/colors';

// Bản đồ chọn vị trí tin (WebView): Leaflet + nền ArcGIS giống bản đồ của Thành (listings/components/mapHtml.ts)
// và form đăng tin của web. Bấm lên bản đồ để đặt ghim.
// App → bản đồ:  window.setPin(lat, lng, zoom)
// Bản đồ → app:  postMessage({ type: 'pick', lat, lng }), { type: 'ready' }
export const PICKER_MAP_HTML = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { margin: 0; height: 100%; width: 100%; background: ${COLORS.background}; }
  .leaflet-control-attribution { font-size: 9px; }
  .pin { width: 22px; height: 22px; border-radius: 50%; background: ${COLORS.foreground};
         border: 4px solid #fff; box-shadow: 0 4px 12px rgba(0,0,0,.3); transform: translate(-11px, -11px); }
</style>
</head>
<body>
<div id="map"></div>
<script>
  var map = L.map('map', { zoomControl: false }).setView([21.0285, 105.8542], 12);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19, attribution: 'Esri'
  }).addTo(map);
  var pin = null;
  var pinIcon = L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [0, 0] });
  function send(msg) { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(msg)); }
  function place(lat, lng) {
    if (pin) pin.setLatLng([lat, lng]); else pin = L.marker([lat, lng], { icon: pinIcon }).addTo(map);
  }
  window.setPin = function (lat, lng, zoom) {
    if (lat == null || lng == null) return;
    place(lat, lng);
    map.setView([lat, lng], zoom || Math.max(map.getZoom(), 15));
  };
  map.on('click', function (e) {
    var lat = +e.latlng.lat.toFixed(6), lng = +e.latlng.lng.toFixed(6);
    place(lat, lng);
    send({ type: 'pick', lat: lat, lng: lng });
  });
  send({ type: 'ready' });
</script>
</body>
</html>`;
