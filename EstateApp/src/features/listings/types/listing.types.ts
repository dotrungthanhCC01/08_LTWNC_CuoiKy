// Kiểu dữ liệu tin đăng — khớp DTO service listing (BE/.../listing/src/listing/dto, entities/listing.enums.ts)

export type ListingType = 'RENT' | 'SALE';
export type PropertyType = 'ROOM' | 'APARTMENT' | 'HOUSE';
export type ListingStatus = 'AVAILABLE' | 'HELD' | 'DEPOSITED' | 'RENTED' | 'HIDDEN';
export type Amenity =
  | 'AIR_CONDITIONER'
  | 'WATER_HEATER'
  | 'WASHING_MACHINE'
  | 'FRIDGE'
  | 'WIFI'
  | 'PARKING'
  | 'ELEVATOR'
  | 'PRIVATE_BATHROOM'
  | 'BALCONY'
  | 'FURNISHED'
  | 'PET_ALLOWED';
export type SearchSort = 'newest' | 'price_asc' | 'price_desc' | 'distance';

// Một tin trong kết quả tìm kiếm / yêu thích (ListingSummaryDto)
export type ListingSummary = {
  id: string;
  ownerId: string;
  listingType: ListingType;
  title: string;
  propertyType: PropertyType;
  priceVnd: number;
  depositAmountVnd: number | null; // null khi SALE
  areaM2: number;
  bedrooms: number | null;
  bathrooms: number | null;
  address: string | null;
  cityId: string;
  city: string;
  districtId: string;
  district: string;
  amenities: Amenity[];
  lat: number;
  lng: number;
  status: ListingStatus;
  coverImageUrl: string | null; // link ảnh tạm (presigned), hết hạn sau ~15 phút
  distanceM?: number;
  createdAt: string;
};

export type ListingImage = { id: string; url: string; sortOrder: number };

// Chi tiết tin (ListingDto của GET /listings/:id)
export type ListingDetail = Omit<ListingSummary, 'coverImageUrl' | 'distanceM'> & {
  description: string | null;
  images: ListingImage[];
  updatedAt: string;
};

// Query của GET /listings (SearchListingsQuery). Mọi trường đều tuỳ chọn.
export type ListingSearchParams = {
  listingType?: ListingType;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  minBedrooms?: number;
  minBathrooms?: number;
  cityId?: string;
  districtId?: string;
  amenities?: Amenity[];
  available?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  sort?: SearchSort;
  page?: number;
  pageSize?: number; // tối đa 50
};

// Bộ lọc trên giao diện = query của BE + 2 bộ lọc BE chưa hỗ trợ (lọc tại app như web)
export type ListingFilters = Omit<ListingSearchParams, 'page' | 'pageSize'> & {
  propertyType?: PropertyType;
  keyword?: string;
};

export type City = { id: string; name: string };
export type District = { id: string; cityId: string; name: string };

// GET /users/:id/public (service identity) — người đăng tin
export type PublicOwner = {
  id: string;
  fullName: string;
  phone: string | null;
  role: 'TENANT' | 'LANDLORD' | 'ADMIN';
  createdAt: string;
};
