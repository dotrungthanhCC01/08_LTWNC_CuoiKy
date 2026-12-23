// Ranh giới tỉnh / quận thật để khoanh vùng trên bản đồ, giống form đăng tin của web
// (smart-estate-web/src/features/properties/lib/adminBoundaries.ts).
// vn-admin.json chép nguyên từ web (public/geo/vn-admin.json, tạo từ GADM 4.1, địa giới trước 1/7/2025
// cho khớp danh mục tỉnh / quận của BE): 5 tỉnh / thành và 79 quận / huyện.
// Khóa tra cứu: tên NFC, bỏ khoảng trắng, chữ thường; quận / huyện là `tỉnh|quận`.

type Ring = [number, number][]; // [lng, lat]
type AdminGeometry =
  | { type: 'Polygon'; coordinates: Ring[] }
  | { type: 'MultiPolygon'; coordinates: Ring[][] };

const DATA = require('./vn-admin.json') as {
  cities: Record<string, AdminGeometry>;
  districts: Record<string, AdminGeometry>;
};

export type LatLngRings = [number, number][][];

const adminKey = (s: string) =>
  s.normalize('NFC').replace(/\s+/g, '').toLowerCase();

const findCity = (city?: string) =>
  city ? DATA.cities[adminKey(city)] : undefined;

const findDistrict = (city?: string, district?: string) =>
  city && district
    ? DATA.districts[`${adminKey(city)}|${adminKey(district)}`]
    : undefined;

// Vòng ngoài của từng đa giác, đổi sang [lat, lng] cho Leaflet
const outerRings = (g: AdminGeometry): LatLngRings => {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  return polys.map(p => p[0].map(([lng, lat]) => [lat, lng]));
};

// Vùng đang chọn (quận, chưa chọn quận thì cả tỉnh) + viền tỉnh khi đang chọn quận
export const regionOf = (
  city?: string,
  district?: string,
): { region: LatLngRings | null; city: LatLngRings | null } => {
  const cityGeom = findCity(city);
  const regionGeom = findDistrict(city, district) ?? cityGeom;
  return {
    region: regionGeom ? outerRings(regionGeom) : null,
    city: cityGeom && regionGeom !== cityGeom ? outerRings(cityGeom) : null,
  };
};

// Tâm khung bao của vùng, làm vị trí ghim mặc định khi vừa chọn tỉnh / quận (giống web)
export const regionCenter = (
  city?: string,
  district?: string,
): { lat: number; lng: number } | null => {
  const { region } = regionOf(city, district);
  if (!region) return null;
  const pts = region.flat();
  const lats = pts.map(p => p[0]);
  const lngs = pts.map(p => p[1]);
  return {
    lat: +((Math.min(...lats) + Math.max(...lats)) / 2).toFixed(6),
    lng: +((Math.min(...lngs) + Math.max(...lngs)) / 2).toFixed(6),
  };
};
