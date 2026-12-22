import { COLORS } from '../../../shared/theme/colors';

// Bản đồ chọn vị trí tin (WebView): Leaflet + nền ArcGIS giống bản đồ của Thành (listings/components/mapHtml.ts)
// và form đăng tin của web. Khoanh vùng quận / tỉnh đã chọn (viền đỏ, ngoài vùng làm mờ, viền tỉnh nét đứt)
// rồi bấm lên bản đồ để đặt ghim.
// App → bản đồ:  window.setRegion(regionRings, cityRings)  (vòng [lat, lng], thu phóng vừa khít vùng)
//                window.setPin(lat, lng)                  (ghim; ra ngoài khung đang xem thì đưa bản đồ tới)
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
  var WORLD = [[-85, -180], [-85, 180], [85, 180], [85, -180]];
  var regionLayer = L.layerGroup().addTo(map);
  // Khung bản đồ chưa dàn trang xong (0×0) thì thu phóng ra tọa độ NaN → đợi có kích thước rồi mới làm
  function whenSized(fn) {
    map.invalidateSize();
    var s = map.getSize();
    if (s.x > 0 && s.y > 0) fn(); else setTimeout(function () { whenSized(fn); }, 50);
  }
  window.setRegion = function (region, city) {
    whenSized(function () { drawRegion(region, city); });
  };
  function drawRegion(region, city) {
    // Không dùng hiệu ứng thu phóng: đang chạy hiệu ứng thì getBounds() vẫn là khung cũ,
    // setPin ngay sau đó sẽ tưởng ghim nằm ngoài và phóng sát vào ghim (mất viền quận)
    regionLayer.clearLayers();
    if (!region || !region.length) return;
    L.polygon([WORLD].concat(region), { stroke: false, fillColor: '#18181b', fillOpacity: 0.18, interactive: false }).addTo(regionLayer);
    if (city) L.polygon(city, { color: '#18181b', weight: 1.2, opacity: 0.45, dashArray: '4, 6', fill: false, interactive: false }).addTo(regionLayer);
    L.polygon(region, { color: '#e11d48', weight: 2.5, opacity: 0.9, fill: false, lineJoin: 'round', interactive: false }).addTo(regionLayer);
    map.fitBounds(L.latLngBounds([].concat.apply([], region)), { padding: [16, 16], maxZoom: 15, animate: false });
  }
  window.setPin = function (lat, lng) {
    if (lat == null || lng == null) return;
    place(lat, lng);
    whenSized(function () {
      if (!map.getBounds().contains([lat, lng])) map.setView([lat, lng], Math.max(map.getZoom(), 15));
    });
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
