"use client";

import { useQuery } from "@tanstack/react-query";

/**
 * Ranh giới hành chính thật cho bản đồ: `public/geo/vn-admin.json`, tạo từ GADM 4.1
 * (địa giới TRƯỚC 1/7/2025 — cùng giai đoạn với danh mục tỉnh/quận của BE).
 * Có 5 tỉnh/thành của BE và toàn bộ quận/huyện (trừ Hoàng Sa — quần đảo).
 * "Thủ Đức" của BE = gộp Quận 2 + Quận 9 + Thủ Đức cũ.
 *
 * Khóa tra cứu: tên NFC, bỏ khoảng trắng, chữ thường; quận/huyện là `tỉnh|quận`.
 */
type Ring = [number, number][]; // [lng, lat]
export type AdminGeometry =
  | { type: "Polygon"; coordinates: Ring[] }
  | { type: "MultiPolygon"; coordinates: Ring[][] };

interface AdminBoundaries {
  cities: Record<string, AdminGeometry>;
  districts: Record<string, AdminGeometry>;
}

export const adminKey = (s: string) => s.normalize("NFC").replace(/\s+/g, "").toLowerCase();

export const useAdminBoundaries = () =>
  useQuery({
    queryKey: ["geo", "vn-admin"],
    queryFn: async (): Promise<AdminBoundaries> => {
      const res = await fetch("/geo/vn-admin.json");
      if (!res.ok) throw new Error(`Không tải được ranh giới (${res.status})`);
      return res.json();
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

export const findCityGeometry = (data: AdminBoundaries | undefined, city?: string) =>
  city ? data?.cities[adminKey(city)] : undefined;

export const findDistrictGeometry = (data: AdminBoundaries | undefined, city?: string, district?: string) =>
  city && district ? data?.districts[`${adminKey(city)}|${adminKey(district)}`] : undefined;

/** Vòng ngoài của từng đa giác, đổi sang [lat, lng] cho Leaflet */
export const outerRingsLatLng = (g: AdminGeometry): [number, number][][] => {
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  return polys.map((p) => p[0].map(([lng, lat]) => [lat, lng] as [number, number]));
};

/** Vòng bao cả bản đồ — làm nền cho lớp làm mờ bên ngoài vùng đang chọn (khoét lỗ đúng hình vùng) */
export const WORLD_RING: [number, number][] = [
  [-85, -180],
  [-85, 180],
  [85, 180],
  [85, -180],
];
