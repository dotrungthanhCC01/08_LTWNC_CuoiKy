import { COLORS } from '../../../shared/theme/colors';

export const MAP_HTML = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { margin: 0; height: 100%; width: 100%; background: ${COLORS.background}; }
  .leaflet-control-attribution { font-size: 9px; }
  .price {
    display: inline-block; transform: translate(-50%, -100%);
    padding: 6px 10px; border-radius: 999px; white-space: nowrap;
    background: ${COLORS.card}; color: ${COLORS.foreground};
    font: 600 12px -apple-system, Roboto, sans-serif;
    box-shadow: 0 4px 12px rgba(0,0,0,.18); border: 1px solid ${COLORS.border};
  }
  .price.active { background: ${COLORS.foreground}; color: ${COLORS.background}; border-color: ${COLORS.foreground}; }
</style>
</head>
<body>
<div id="map"></div>
<script>
  var map = L.map('map', { zoomControl: false, attributionControl: true }).setView([16.2, 106.5], 5);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19, attribution: 'Esri'
  }).addTo(map);
  var markers = {};
  var selected = null;

  var WORLD = [[-85, -180], [-85, 180], [85, 180], [85, -180]];
  var regionLayer = L.layerGroup().addTo(map);
  var hasRegion = false;
  function whenSized(fn) {
    map.invalidateSize();
    var s = map.getSize();
    if (s.x > 0 && s.y > 0) fn(); else setTimeout(function () { whenSized(fn); }, 50);
  }
  window.setRegion = function (region, city) {
    regionLayer.clearLayers();
    hasRegion = !!(region && region.length);
    if (!hasRegion) return;
    L.polygon([WORLD].concat(region), { stroke: false, fillColor: '#18181b', fillOpacity: 0.16, interactive: false }).addTo(regionLayer);
    if (city) L.polygon(city, { color: '#18181b', weight: 1.2, opacity: 0.45, dashArray: '4, 6', fill: false, interactive: false }).addTo(regionLayer);
    L.polygon(region, { color: '#18181b', weight: 2.5, opacity: 0.9, fill: false, lineJoin: 'round', interactive: false }).addTo(regionLayer);
    whenSized(function () {
      map.fitBounds(L.latLngBounds([].concat.apply([], region)), { padding: [24, 24], maxZoom: 15 });
    });
  };
  function send(msg) { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(msg)); }
  function icon(label, active) {
    return L.divIcon({ className: '', html: '<div class="price' + (active ? ' active' : '') + '">' + label + '</div>', iconSize: [0, 0] });
  }
  window.selectListing = function (id) {
    if (selected && markers[selected]) markers[selected].setIcon(icon(markers[selected].label, false));
    selected = id;
    if (id && markers[id]) {
      markers[id].setIcon(icon(markers[id].label, true));
      markers[id].setZIndexOffset(1000);
      map.panTo(markers[id].getLatLng(), { animate: true });
    }
  };
  window.setListings = function (items) {
    Object.keys(markers).forEach(function (k) { map.removeLayer(markers[k]); });
    markers = {}; selected = null;
    var bounds = [];
    items.forEach(function (it) {
      var m = L.marker([it.lat, it.lng], { icon: icon(it.label, false) }).addTo(map);
      m.label = it.label;
      m.on('click', function () { window.selectListing(it.id); send({ type: 'select', id: it.id }); });
      markers[it.id] = m;
      bounds.push([it.lat, it.lng]);
    });
    if (bounds.length && !hasRegion) map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
  };
  map.on('click', function () { window.selectListing(null); send({ type: 'select', id: null }); });
  send({ type: 'ready' });
</script>
</body>
</html>`;
