import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { markDeleted, syncOwnerListings } from "@/features/admin/api/admin.api";
import { useAuth } from "@/features/auth/context/AuthContext";
import { api } from "@/lib/axios";
/**
 * API BĐS (service listing của BE, qua gateway /api/v1/listings).
 * BE gọi một BĐS là `listing` = sản phẩm cho thuê (không phải bài blog).
 * Hiện chỉ khu chủ trọ dùng; các trang người dùng vẫn chạy dữ liệu giả.
 */

// ─── Kiểu dữ liệu BE ─────────────────────────────────────────────────────────
export type BeListingType = "ROOM" | "APARTMENT" | "HOUSE";
export type BeListingKind = "RENT" | "SALE";
export type BeListingStatus = "AVAILABLE" | "HELD" | "DEPOSITED" | "RENTED" | "HIDDEN";
export type BeApprovalStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED";

export const BE_AMENITIES = [
  "AIR_CONDITIONER",
  "WATER_HEATER",
  "WASHING_MACHINE",
  "FRIDGE",
  "WIFI",
  "PARKING",
  "ELEVATOR",
  "PRIVATE_BATHROOM",
  "BALCONY",
  "FURNISHED",
  "PET_ALLOWED",
] as const;
export type BeAmenity = (typeof BE_AMENITIES)[number];

export const AMENITY_LABEL: Record<BeAmenity, string> = {
  AIR_CONDITIONER: "Điều hòa",
  WATER_HEATER: "Nóng lạnh",
  WASHING_MACHINE: "Máy giặt",
  FRIDGE: "Tủ lạnh",
  WIFI: "Wifi",
  PARKING: "Chỗ để xe",
  ELEVATOR: "Thang máy",
  PRIVATE_BATHROOM: "WC riêng",
  BALCONY: "Ban công",
  FURNISHED: "Đầy đủ nội thất",
  PET_ALLOWED: "Cho nuôi thú cưng",
};

export const LISTING_TYPE_LABEL: Record<BeListingType, string> = {
  ROOM: "Phòng trọ",
  APARTMENT: "Căn hộ",
  HOUSE: "Nhà nguyên căn",
};

/** Trường chung của tìm kiếm (ListingSummaryDto) và chi tiết (ListingDto) */
export interface BeListing {
  id: string;
  ownerId: string;
  /** v2.0: RENT (cho thuê) | SALE (cần bán) */
  listingType: BeListingKind;
  title: string;
  description?: string | null;
  propertyType: BeListingType;
  /** RENT: giá thuê tháng; SALE: giá bán */
  priceVnd: number;
  /** BE tự tính 10% giá thuê; null khi SALE */
  depositAmountVnd: number | null;
  areaM2: number;
  /** null = chưa khai */
  bedrooms: number | null;
  bathrooms: number | null;
  address: string | null;
  cityId: string;
  city: string;
  districtId: string;
  district: string;
  amenities: BeAmenity[];
  lat: number;
  lng: number;
  status: BeListingStatus;
  createdAt: string;
  updatedAt?: string;
  /** Chi tiết, "của tôi" */
  approvalStatus?: BeApprovalStatus;
  rejectReason?: string | null;
  images?: { id: string; url: string; sortOrder?: number }[];
  /** Tìm kiếm */
  coverImageUrl?: string | null;
  distanceM?: number;
}

/**
 * Body POST /listings (CreateListingDto). PATCH nhận một phần các trường này, trừ `listingType`.
 * KHÔNG gửi tiền cọc (BE tự tính 10% giá thuê); tỉnh / quận gửi id (GET /cities, /districts).
 */
export interface ListingInput {
  /** Chỉ đặt khi tạo, không sửa được */
  listingType?: BeListingKind;
  title: string;
  description?: string;
  propertyType: BeListingType;
  /** RENT: giá thuê tháng ≥ 500.000; SALE: giá bán */
  priceVnd: number;
  areaM2: number;
  /** 0–50; null (khi sửa) = xóa giá trị */
  bedrooms?: number | null;
  bathrooms?: number | null;
  address: string;
  cityId: string;
  districtId: string;
  amenities?: BeAmenity[];
  lat: number;
  lng: number;
}

/** Giá thuê tối thiểu của BE (tin RENT) */
export const MIN_RENT_PRICE_VND = 500_000;

/**
 * Tin đăng đã đổi sang dạng giao diện chủ trọ dùng.
 * Kiểu riêng, KHÔNG phụ thuộc `Property` (dữ liệu giả) của các trang người dùng.
 */
export interface ManagedProperty {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  /** RENT: cho thuê, SALE: cần bán */
  listingType: BeListingKind;
  priceVnd: number;
  /** BE tự tính 10% giá thuê; tin bán = 0 (BE trả null) */
  depositAmountVnd: number;
  propertyType: BeListingType;
  propertyTypeLabel: string;
  beStatus: BeListingStatus;
  approvalStatus?: BeApprovalStatus;
  rejectReason?: string | null;
  area: number;
  bedrooms: number | null;
  bathrooms: number | null;
  address: string;
  cityId: string;
  districtId: string;
  district: string;
  city: string;
  lat: number;
  lng: number;
  /** Nhãn tiếng Việt */
  amenities: string[];
  /** Mã BE (WIFI, PARKING...) */
  amenityCodes: BeAmenity[];
  images: string[];
  thumbnailUrl: string;
  postedAt: string;
  updatedAt?: string;
  isNew: boolean;
  distanceM?: number;
}

// ─── Đổi BE → giao diện ──────────────────────────────────────────────────────
export const LISTING_PLACEHOLDER = "/images/listing-placeholder.svg";

const WEEK_MS = 7 * 24 * 3600 * 1000;

export const toProperty = (l: BeListing): ManagedProperty => {
  const images = l.images?.length
    ? [...l.images].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).map((i) => i.url)
    : l.coverImageUrl
      ? [l.coverImageUrl]
      : [];
  return {
    id: l.id,
    ownerId: l.ownerId,
    title: l.title,
    description: l.description ?? "",
    listingType: l.listingType ?? "RENT",
    priceVnd: l.priceVnd,
    // Tin bán không có cọc (null); giao diện chủ trọ hiện 0
    depositAmountVnd: l.depositAmountVnd ?? 0,
    propertyType: l.propertyType,
    propertyTypeLabel: LISTING_TYPE_LABEL[l.propertyType],
    beStatus: l.status,
    approvalStatus: l.approvalStatus,
    rejectReason: l.rejectReason,
    area: l.areaM2,
    bedrooms: l.bedrooms ?? null,
    bathrooms: l.bathrooms ?? null,
    address: l.address ?? "",
    cityId: l.cityId,
    districtId: l.districtId,
    district: l.district,
    city: l.city,
    lat: l.lat,
    lng: l.lng,
    amenities: l.amenities.map((a) => AMENITY_LABEL[a] ?? a),
    amenityCodes: l.amenities,
    images: images.length ? images : [LISTING_PLACEHOLDER],
    thumbnailUrl: l.coverImageUrl ?? images[0] ?? LISTING_PLACEHOLDER,
    postedAt: l.createdAt,
    updatedAt: l.updatedAt,
    isNew: Date.now() - Date.parse(l.createdAt) < WEEK_MS,
    distanceM: l.distanceM,
  };
};

// ─── Gọi API ─────────────────────────────────────────────────────────────────
/** Tham số GET /listings mà BE nhận (SearchListingsQuery). Gửi trường lạ → 400. */
export interface ListingSearchParams {
  listingType?: BeListingKind;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  minBedrooms?: number;
  minBathrooms?: number;
  cityId?: string;
  districtId?: string;
  amenities?: BeAmenity[];
  /** true: chỉ tin còn trống (AVAILABLE) */
  available?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  sort?: "newest" | "price_asc" | "price_desc" | "distance";
}

// ─── Danh mục tỉnh / quận (GET /cities, GET /districts?cityId=) ─────────────
export interface City {
  id: string;
  name: string;
}
export interface District {
  id: string;
  cityId: string;
  name: string;
}

export const useCities = () =>
  useQuery({
    queryKey: ["locations", "cities"],
    queryFn: async () => (await api.get<City[]>("/cities", { params: { pageSize: 50 } })).data,
    staleTime: 3_600_000,
  });

export const useDistricts = (cityId: string | undefined) =>
  useQuery({
    queryKey: ["locations", "districts", cityId],
    queryFn: async () => (await api.get<District[]>("/districts", { params: { cityId, pageSize: 50 } })).data,
    enabled: !!cityId,
    staleTime: 3_600_000,
  });

const toQuery = (p: ListingSearchParams, page: number, pageSize: number) => ({
  ...p,
  amenities: p.amenities?.length ? p.amenities.join(",") : undefined,
  page,
  pageSize,
});

/** GET /listings, gom mọi trang (tối đa 10 × 50 tin) để giao diện lọc thêm các tiêu chí BE chưa hỗ trợ. */
export const fetchAllListings = async (params: ListingSearchParams = {}) => {
  const all: ManagedProperty[] = [];
  for (let page = 1; page <= 10; page++) {
    const res = await api.get<BeListing[]>("/listings", { params: { ...toQuery(params, page, 50), available: true } });
    all.push(...res.data.map(toProperty));
    if (page >= (res.meta.totalPages ?? 1)) break;
  }
  return all;
};

export const fetchListing = async (id: string) => toProperty((await api.get<BeListing>(`/listings/${id}`)).data);

/** id của BE là UUID; id cũ của dữ liệu mẫu ("1", "2"...) bỏ qua để khỏi gọi API lỗi 400 */
export const isListingId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

// ─── Hook: người thuê / khách ───────────────────────────────────────────────
export const useListings = (params: ListingSearchParams = {}) =>
  useQuery({ queryKey: ["listings", "search", params], queryFn: () => fetchAllListings(params), staleTime: 60_000 });

export const useListing = (id: string | undefined) =>
  useQuery({
    queryKey: ["listings", "detail", id],
    queryFn: () => fetchListing(id!),
    enabled: !!id && isListingId(id),
    retry: false,
  });

/** Lấy nhiều tin theo id (yêu thích, so sánh) */
export const useListingsByIds = (ids: string[]) => {
  const valid = ids.filter(isListingId);
  return useQuery({
    queryKey: ["listings", "byIds", valid],
    queryFn: async () => {
      const results = await Promise.allSettled(valid.map(fetchListing));
      return results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    },
    enabled: valid.length > 0,
    placeholderData: (prev) => prev,
  });
};

// ─── Hook: chủ trọ ───────────────────────────────────────────────────────────
const MINE_KEY = ["listings", "mine"] as const;

export const useMyListings = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: MINE_KEY,
    queryFn: async () => {
      const all: ManagedProperty[] = [];
      for (let page = 1; page <= 10; page++) {
        const res = await api.get<BeListing[]>("/listings/mine", { params: { page, pageSize: 50 } });
        all.push(...res.data.map(toProperty));
        if (page >= (res.meta.totalPages ?? 1)) break;
      }
      // Hàng đợi duyệt của admin (lưu ở trình duyệt) lấy ảnh mới + biết tin nào đã bị xóa
      if (user) syncOwnerListings({ id: user.id, fullName: user.name, email: user.email }, all);
      return all;
    },
  });
};

const useInvalidateListings = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["listings"] });
};

/** Ẩn / hiện / xóa tin của tôi */
export const useListingAction = () => {
  const invalidate = useInvalidateListings();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: "hide" | "unhide" | "delete" }) =>
      action === "delete" ? api.delete(`/listings/${id}`) : api.post(`/listings/${id}/${action}`),
    onSuccess: (_res, { id, action }) => {
      if (action === "delete") markDeleted(id);
      return invalidate();
    },
  });
};

/** Tải một ảnh: xin presigned URL → PUT thẳng lên S3 → báo BE xác nhận */
export const uploadListingImage = async (listingId: string, file: File) => {
  const { uploadUrl, key } = (
    await api.post<{ uploadUrl: string; key: string }>(`/listings/${listingId}/images/upload-url`, {
      contentType: file.type,
    })
  ).data;
  await axios.put(uploadUrl, file, { headers: { "Content-Type": file.type } });
  // BE trả ảnh vừa xác nhận { id, url, sortOrder } (url là presigned GET)
  return (await api.post<{ id: string; url: string; sortOrder: number }>(`/listings/${listingId}/images`, { key })).data;
};

/**
 * Sửa tin: PATCH /listings/:id (chỉ gửi trường thay đổi) + tải thêm ảnh mới.
 * BE: sửa tiêu đề, mô tả, loại, địa chỉ, vị trí hoặc thêm ảnh → tin về PENDING_REVIEW (admin duyệt lại);
 * chỉ sửa giá, tiền cọc, diện tích, tiện ích → giữ trạng thái duyệt.
 */
export const useUpdateListing = () => {
  const invalidate = useInvalidateListings();
  return useMutation({
    mutationFn: async ({ id, changes, files }: { id: string; changes: Partial<ListingInput>; files: File[] }) => {
      const failed: string[] = [];
      let latest: BeListing | undefined;
      if (Object.keys(changes).length) latest = (await api.patch<BeListing>(`/listings/${id}`, changes)).data;
      for (const f of files) {
        try {
          await uploadListingImage(id, f);
        } catch {
          failed.push(f.name);
        }
      }
      // Có ảnh mới (hoặc không đổi gì) → đọc lại tin từ danh sách "của tôi" để có ảnh / trạng thái duyệt mới nhất
      if (files.length || !latest) {
        for (let page = 1; page <= 10; page++) {
          const res = await api.get<BeListing[]>("/listings/mine", { params: { page, pageSize: 50 } });
          const found = res.data.find((l) => l.id === id);
          if (found) {
            latest = found;
            break;
          }
          if (page >= (res.meta.totalPages ?? 1)) break;
        }
      }
      if (!latest) throw new Error("Không đọc lại được tin vừa sửa");
      return { listing: toProperty(latest), failedImages: failed };
    },
    onSuccess: invalidate,
  });
};

/** Đăng tin mới (+ ảnh). Tin mới ở trạng thái chờ duyệt. */
export const useCreateListing = () => {
  const invalidate = useInvalidateListings();
  return useMutation({
    mutationFn: async ({ input, files }: { input: ListingInput; files: File[] }) => {
      const created = (await api.post<BeListing>("/listings", input)).data;
      const failed: string[] = [];
      const uploaded: { id: string; url: string; sortOrder: number }[] = [];
      for (const f of files) {
        try {
          uploaded.push(await uploadListingImage(created.id, f));
        } catch {
          failed.push(f.name);
        }
      }
      // POST /listings trả về lúc chưa có ảnh → gắn ảnh vừa tải để bản ghi trả ra (hàng đợi duyệt của admin) có ảnh
      const images = [...(created.images ?? []), ...uploaded].sort((a, b) => a.sortOrder - b.sortOrder);
      const withImages: BeListing = { ...created, images, coverImageUrl: created.coverImageUrl ?? images[0]?.url ?? null };
      return { listing: toProperty(withImages), failedImages: failed };
    },
    onSuccess: invalidate,
  });
};
