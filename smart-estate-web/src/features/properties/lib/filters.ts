import type { BeAmenity, ListingSearchParams } from "@/features/listings/api/listings.api";
import { BE_AMENITIES } from "@/features/listings/api/listings.api";

/**
 * Bộ lọc tìm kiếm BĐS — chỉ gồm tiêu chí GET /listings hỗ trợ,
 * trừ `propertyType` và `keyword` (BE chưa có tham số → lọc ở FE trên kết quả BE trả).
 */
export interface PropertyFilterValues {
  /** FE lọc theo tiêu đề / địa chỉ / mô tả (BE chưa có `q`) */
  keyword: string;
  cityId: string;
  districtId: string;
  /** rent = RENT, buy = SALE */
  listingType: "" | "rent" | "buy";
  /** student_room | apartment | house | family (căn hộ + nhà) — FE lọc */
  propertyType: string;
  /** "min-max": thuê tính theo triệu/tháng, bán tính theo tỷ; max 999 = không giới hạn */
  priceRange: string;
  minArea: string;
  maxArea: string;
  /** Số tối thiểu: "", "1", "2", "3", "4" */
  minBedrooms: string;
  minBathrooms: string;
  amenities: BeAmenity[];
  /** Chỉ tin còn trống (AVAILABLE) */
  available: boolean;
}

export const EMPTY_FILTERS: PropertyFilterValues = {
  keyword: "",
  cityId: "",
  districtId: "",
  listingType: "",
  propertyType: "",
  priceRange: "",
  minArea: "",
  maxArea: "",
  minBedrooms: "",
  minBathrooms: "",
  amenities: [],
  available: false,
};

export type SortKey = "newest" | "price-asc" | "price-desc" | "area";

const num = (s: string) => (s.trim() && !Number.isNaN(Number(s)) ? Number(s) : undefined);

/** Bộ lọc → tham số BE. Giá đổi ra VND theo đơn vị của nhu cầu (thuê: triệu, bán: tỷ). */
export const toBeParams = (f: PropertyFilterValues, sort: SortKey): ListingSearchParams => {
  const unit = f.listingType === "buy" ? 1e9 : 1e6;
  const [minS, maxS] = f.priceRange ? f.priceRange.split("-") : [];
  const minP = num(minS ?? "");
  const maxP = num(maxS ?? "");
  return {
    ...(f.listingType ? { listingType: f.listingType === "buy" ? "SALE" : "RENT" } : {}),
    ...(f.cityId ? { cityId: f.cityId } : {}),
    ...(f.districtId ? { districtId: f.districtId } : {}),
    ...(minP ? { minPrice: Math.round(minP * unit) } : {}),
    ...(maxP && maxP < 999 ? { maxPrice: Math.round(maxP * unit) } : {}),
    ...(num(f.minArea) ? { minArea: num(f.minArea) } : {}),
    ...(num(f.maxArea) ? { maxArea: num(f.maxArea) } : {}),
    ...(num(f.minBedrooms) ? { minBedrooms: num(f.minBedrooms) } : {}),
    ...(num(f.minBathrooms) ? { minBathrooms: num(f.minBathrooms) } : {}),
    ...(f.amenities.length ? { amenities: f.amenities } : {}),
    ...(f.available ? { available: true } : {}),
    // BE chưa sắp xếp theo diện tích → lấy mới nhất rồi FE sắp xếp
    sort: sort === "price-asc" ? "price_asc" : sort === "price-desc" ? "price_desc" : "newest",
  };
};

/** URL → bộ lọc (giữ được khi tải lại / bấm quay lại, link từ trang chủ) */
export const filtersFromSearchParams = (sp: URLSearchParams | { get(k: string): string | null }): PropertyFilterValues => {
  const type = sp.get("type");
  return {
    keyword: sp.get("q") ?? "",
    cityId: sp.get("cityId") ?? "",
    districtId: sp.get("districtId") ?? "",
    listingType: type === "rent" || type === "buy" ? type : "",
    propertyType: sp.get("category") ?? "",
    priceRange: sp.get("price") ?? "",
    minArea: sp.get("minArea") ?? "",
    maxArea: sp.get("maxArea") ?? "",
    minBedrooms: sp.get("beds") ?? "",
    minBathrooms: sp.get("baths") ?? "",
    amenities: (sp.get("amenities") ?? "")
      .split(",")
      .filter((a): a is BeAmenity => (BE_AMENITIES as readonly string[]).includes(a)),
    available: sp.get("available") === "1",
  };
};

/** Bộ lọc → URL */
export const filtersToSearchParams = (f: PropertyFilterValues) => {
  const p = new URLSearchParams();
  if (f.keyword) p.set("q", f.keyword);
  if (f.cityId) p.set("cityId", f.cityId);
  if (f.districtId) p.set("districtId", f.districtId);
  if (f.listingType) p.set("type", f.listingType);
  if (f.propertyType) p.set("category", f.propertyType);
  if (f.priceRange) p.set("price", f.priceRange);
  if (f.minArea) p.set("minArea", f.minArea);
  if (f.maxArea) p.set("maxArea", f.maxArea);
  if (f.minBedrooms) p.set("beds", f.minBedrooms);
  if (f.minBathrooms) p.set("baths", f.minBathrooms);
  if (f.amenities.length) p.set("amenities", f.amenities.join(","));
  if (f.available) p.set("available", "1");
  return p;
};

/** Số tiêu chí đang bật (hiện trên nút bộ lọc) */
export const countActiveFilters = (f: PropertyFilterValues) =>
  [f.cityId, f.districtId, f.listingType, f.propertyType, f.priceRange, f.minArea || f.maxArea, f.minBedrooms, f.minBathrooms, f.available]
    .filter(Boolean).length + f.amenities.length;
