type Ring = [number, number][];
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

const outerRings = (g: AdminGeometry): LatLngRings => {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  return polys.map(p => p[0].map(([lng, lat]) => [lat, lng]));
};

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
