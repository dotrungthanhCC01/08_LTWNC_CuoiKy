"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import {
  AMENITY_LABEL,
  LISTING_PLACEHOLDER,
  LISTING_TYPE_LABEL,
  isListingId,
  type BeAmenity,
  type BeListing,
  type BeListingType,
  type ListingSearchParams,
} from "@/features/listings/api/listings.api";
import {
  MOCK_PROPERTIES,
  type Property,
  type PropertyStatus,
  type PropertyType,
} from "@/features/properties/data/mockProperties";

// ─── Ảnh minh họa ────────────────────────────────────────────────────────────
// Tin BE chưa có ảnh (hoặc ảnh lỗi, vd. key cũ không có trên kho R2) → mượn bộ ảnh mẫu cùng loại BĐS,
// cố định theo id tin, và giao diện gắn nhãn "Ảnh minh họa".
const POOL_TYPES: Record<BeListingType, PropertyType[]> = {
  ROOM: ["student_room"],
  APARTMENT: ["apartment"],
  HOUSE: ["house", "villa"],
};

const hashId = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const illustrativeFor = (id: string, type: BeListingType) => {
  const pool = MOCK_PROPERTIES.filter((p) => POOL_TYPES[type].includes(p.propertyType) && p.images.length);
  const list = pool.length ? pool : MOCK_PROPERTIES;
  const pick = list[hashId(id) % list.length];
  return { images: pick.images, thumbnailUrl: pick.thumbnailUrl };
};

/** Ảnh thật của BE → ảnh minh họa thay thế khi ảnh thật không tải được */
const fallbackBySrc = new Map<string, string>();

/**
 * Tin đăng công khai từ BE (GET /listings, GET /listings/:id) đổi sang kiểu `Property`
 * mà card / trang chi tiết đang dùng. Trường BE chưa có để trống → giao diện hiện nhãn "BE chưa có".
 */

const TYPE_FROM_BE: Record<BeListingType, PropertyType> = {
  ROOM: "student_room",
  APARTMENT: "apartment",
  HOUSE: "house",
};

const STATUS_FROM_BE: Record<BeListing["status"], PropertyStatus> = {
  AVAILABLE: "active",
  HELD: "pending",
  DEPOSITED: "pending",
  RENTED: "rented",
  HIDDEN: "pending",
};

const num = (n: number, digits = 1) => n.toLocaleString("vi-VN", { maximumFractionDigits: digits });

/** Giá đầy đủ, đúng số BE trả (dùng ở trang chi tiết), ví dụ 2.555.555 đ */
const exactVnd = (v: number) => `${v.toLocaleString("vi-VN")} đ`;

/** Giá rút gọn cho card: 3,2 tr · 2,56 tỷ · 800 nghìn */
const shortVnd = (v: number) =>
  v >= 1e9 ? `${num(v / 1e9, 2)} tỷ` : v >= 1e6 ? `${num(v / 1e6, 1)} tr` : `${num(v / 1e3, 0)} nghìn`;

/** `price` giữ đơn vị cũ cho bộ lọc/sắp xếp: thuê tính triệu/tháng, bán tính tỷ */
const formatPrice = (l: BeListing) => {
  const v = l.priceVnd;
  if (l.listingType === "SALE") {
    return { price: v / 1e9, priceUnit: "tỷ", priceDisplay: shortVnd(v), priceExact: exactVnd(v) };
  }
  return {
    price: v / 1e6,
    priceUnit: "triệu/tháng",
    priceDisplay: `${shortVnd(v)}/tháng`,
    priceExact: `${exactVnd(v)}/tháng`,
  };
};

const WEEK_MS = 7 * 24 * 3600 * 1000;

/** Ảnh thật nếu có; không có thì ảnh minh họa (đánh dấu illustrativeImages). Ghi nhớ ảnh thay thế cho từng ảnh thật. */
const withImages = (l: BeListing, real: string[]) => {
  const ill = illustrativeFor(l.id, l.propertyType);
  if (!real.length) return { images: ill.images, thumbnailUrl: ill.thumbnailUrl, illustrativeImages: true };
  real.forEach((src, i) => fallbackBySrc.set(src, ill.images[i % ill.images.length]));
  const thumbnailUrl = l.coverImageUrl ?? real[0];
  fallbackBySrc.set(thumbnailUrl, ill.thumbnailUrl);
  return { images: real, thumbnailUrl, illustrativeImages: false };
};

export const beToProperty = (l: BeListing): Property => {
  const images = l.images?.length
    ? [...l.images].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).map((i) => i.url)
    : l.coverImageUrl
      ? [l.coverImageUrl]
      : [];
  return {
    id: l.id,
    title: l.title,
    description: l.description ?? "",
    ...formatPrice(l),
    listingType: l.listingType === "SALE" ? "buy" : "rent",
    propertyType: TYPE_FROM_BE[l.propertyType],
    targetSegment: l.propertyType === "ROOM" ? "student" : "family",
    status: STATUS_FROM_BE[l.status],
    area: l.areaM2,
    bedrooms: l.bedrooms ?? undefined,
    bathrooms: l.bathrooms ?? undefined,
    city: l.city,
    district: l.district,
    // Địa chỉ đầy đủ: số nhà / ngõ (address) + quận + tỉnh
    address: [l.address, l.district, l.city].filter(Boolean).join(", "),
    lat: l.lat,
    lng: l.lng,
    ...withImages(l, images),
    isFeatured: false,
    isPopular: false,
    isNew: Date.now() - Date.parse(l.createdAt) < WEEK_MS,
    postedAt: l.createdAt,
    amenities: l.amenities.map((a: BeAmenity) => AMENITY_LABEL[a] ?? a),
    amenityCodes: l.amenities,
    fromBe: true,
    ownerId: l.ownerId,
    priceVnd: l.priceVnd,
    depositAmountVnd: l.depositAmountVnd,
    beStatus: l.status,
    propertyTypeLabel: LISTING_TYPE_LABEL[l.propertyType],
    cityId: l.cityId,
    districtId: l.districtId,
    distanceM: l.distanceM,
  };
};

/** Tất cả tin công khai (BE đã loại tin ẩn, chưa duyệt). Gom tối đa 10 trang × 50 tin; giao diện tự lọc thêm. */
const fetchPublicProperties = async (): Promise<Property[]> => {
  const all: Property[] = [];
  for (let page = 1; page <= 10; page++) {
    const res = await api.get<BeListing[]>("/listings", { params: { page, pageSize: 50, sort: "newest", available: true } });
    all.push(...res.data.map(beToProperty));
    if (page >= (res.meta.totalPages ?? 1)) break;
  }
  return all;
};

/** Trang công khai chỉ hiện tin còn trống (BE `available=true`): giữ chỗ / đã cọc / đã cho thuê không hiện */
export const usePublicProperties = () =>
  useQuery({ queryKey: ["properties", "public"], queryFn: fetchPublicProperties, staleTime: 60_000 });

/** Chi tiết một tin. id không phải UUID (link dữ liệu mẫu cũ) thì không gọi BE. */
export const useBeProperty = (id: string | undefined) =>
  useQuery({
    queryKey: ["properties", "detail", id],
    queryFn: async () => beToProperty((await api.get<BeListing>(`/listings/${id}`)).data),
    enabled: !!id && isListingId(id),
    retry: false,
  });

/** Tin tương tự: cùng quận/huyện, cùng loại thuê/bán */
export const useSimilarProperties = (p: Property | undefined) =>
  useQuery({
    queryKey: ["properties", "similar", p?.id],
    enabled: !!p?.fromBe && !!p.districtId,
    queryFn: async () => {
      const res = await api.get<BeListing[]>("/listings", {
        params: {
          districtId: p!.districtId,
          listingType: p!.listingType === "buy" ? "SALE" : "RENT",
          pageSize: 4,
          available: true,
        },
      });
      return res.data.map(beToProperty).filter((x) => x.id !== p!.id).slice(0, 3);
    },
    staleTime: 60_000,
  });

/** Nhãn trạng thái BĐS cho tin BE (card, chi tiết) */
export const BE_STATUS_BADGE: Partial<Record<NonNullable<Property["beStatus"]>, string>> = {
  HELD: "Đang giữ chỗ",
  DEPOSITED: "Đã đặt cọc",
  RENTED: "Đã cho thuê",
};

/** Ảnh không tải được (vd. key ảnh cũ không có trên kho R2 → 404) thì thay bằng ảnh placeholder */
export const imgFallback = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (img.dataset.fallback === "placeholder") return;
  const original = img.dataset.fallback ? undefined : img.getAttribute("src") ?? "";
  const ill = original ? fallbackBySrc.get(original) : undefined;
  img.dataset.fallback = ill ? "illustrative" : "placeholder";
  img.src = ill ?? LISTING_PLACEHOLDER;
  // Hiện nhãn "Ảnh minh họa" đặt sẵn (ẩn) cạnh ảnh
  if (ill) img.parentElement?.querySelector<HTMLElement>("[data-illustrative-badge]")?.removeAttribute("hidden");
};

// ─── Mục ở trang chủ: mỗi mục một lời gọi GET /listings, lấy tối đa `limit` tin ─────────
export interface ListingSectionQuery {
  /** BE lọc được: RENT | SALE */
  listingType?: "RENT" | "SALE";
  /** BE CHƯA lọc được → lấy 50 tin mới nhất rồi lọc ở FE */
  propertyTypes?: BeListingType[];
  limit?: number;
}

/** Trả về `items` (≤ limit) và `total` (tổng số tin khớp, để hiện "Xem tất cả (N)") */
export const useListingSection = ({ listingType, propertyTypes, limit = 6 }: ListingSectionQuery) =>
  useQuery({
    queryKey: ["properties", "section", listingType ?? "ALL", propertyTypes?.join(",") ?? "ALL", limit],
    staleTime: 60_000,
    queryFn: async () => {
      const needClientFilter = !!propertyTypes?.length;
      const res = await api.get<BeListing[]>("/listings", {
        params: { sort: "newest", available: true, pageSize: needClientFilter ? 50 : limit, ...(listingType ? { listingType } : {}) },
      });
      const rows = needClientFilter ? res.data.filter((l) => propertyTypes!.includes(l.propertyType)) : res.data;
      return {
        items: rows.slice(0, limit).map(beToProperty),
        total: needClientFilter ? rows.length : (res.meta.total ?? rows.length),
        clientFiltered: needClientFilter,
      };
    },
  });

/** Tag loại BĐS cạnh giá (Phòng trọ / Căn hộ / Nhà nguyên căn) — cùng tên với bộ lọc */
export const typeTagCls =
  "inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11.5px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200";

/**
 * Nhiều tin theo id (so sánh, yêu thích): id UUID → GET /listings/:id, id cũ ("prop-001") → dữ liệu mẫu.
 * Tin lỗi / không còn công khai thì bỏ qua. Giữ đúng thứ tự `ids`.
 */
export const usePropertiesByIds = (ids: string[]) =>
  useQuery({
    queryKey: ["properties", "byIds", ids],
    enabled: ids.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const results = await Promise.allSettled(
        ids.map(async (id) =>
          isListingId(id)
            ? beToProperty((await api.get<BeListing>(`/listings/${id}`)).data)
            : MOCK_PROPERTIES.find((p) => p.id === id),
        ),
      );
      return results.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
    },
  });

/**
 * Tìm kiếm theo bộ lọc: gửi các tham số BE nhận (ListingSearchParams) lên GET /listings,
 * gom mọi trang (tối đa 10 × 50 tin). Lọc BE chưa có (loại BĐS, từ khoá) làm ở trang danh sách.
 */
export const useSearchProperties = (params: ListingSearchParams) =>
  useQuery({
    queryKey: ["properties", "search", params],
    staleTime: 30_000,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<Property[]> => {
      const { amenities, ...rest } = params;
      const all: Property[] = [];
      for (let page = 1; page <= 10; page++) {
        const res = await api.get<BeListing[]>("/listings", {
          params: { ...rest, ...(amenities?.length ? { amenities: amenities.join(",") } : {}), available: true, page, pageSize: 50 },
        });
        all.push(...res.data.map(beToProperty));
        if (page >= (res.meta.totalPages ?? 1)) break;
      }
      return all;
    },
  });

/** Giá VND thật của một BĐS (tin BE có priceVnd; dữ liệu mẫu: bán tính tỷ, thuê tính triệu) */
export const priceVndOf = (p: Property): number =>
  p.priceVnd ?? (p.listingType === "buy" ? p.price * 1e9 : p.price * 1e6);

/** Đơn giá theo m², rút gọn: "45,2 tr/m²" · "850 nghìn/m²" */
export const pricePerM2Label = (p: Property): string | null => {
  if (!p.area || p.area <= 0) return null;
  const v = priceVndOf(p) / p.area;
  if (v >= 1e6) return `${num(v / 1e6, 1)} tr/m²`;
  if (v >= 1e3) return `${num(v / 1e3, 0)} nghìn/m²`;
  return `${num(v, 0)} đ/m²`;
};
