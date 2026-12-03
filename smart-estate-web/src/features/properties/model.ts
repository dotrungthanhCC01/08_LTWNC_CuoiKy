/**
 * Kiểu dữ liệu tin đăng dùng ở giao diện (đổi từ BE qua `beToProperty` trong api/properties.api.ts)
 * và các lựa chọn cố định của bộ lọc. KHÔNG chứa dữ liệu tin: mọi tin lấy từ BE.
 */

export type PropertyType = "apartment" | "house" | "villa" | "land" | "office" | "shophouse" | "student_room";
export type ListingType = "buy" | "rent";
export type PropertyStatus = "active" | "pending" | "sold" | "rented";
export type TargetSegment = "student" | "family" | "luxury" | "investor";

export interface PropertyRoomImage {
  name: string;
  url: string;
}

export type PosterType = "owner" | "broker" | "developer";

export interface Property {
  id: string;
  title: string;
  tagline?: string;
  description: string;
  price: number;           // VND — in billions for buy, in millions/month for rent
  priceUnit: string;       // "tỷ" | "triệu/tháng" | "nghìn/tháng"
  priceDisplay: string;    // formatted string e.g. "4.5 Tỷ" or "18 Triệu/tháng"
  priceExact?: string;     // giá đầy đủ đúng số BE trả (trang chi tiết), vd "2.555.555 đ/tháng"
  listingType: ListingType;
  propertyType: PropertyType;
  targetSegment?: TargetSegment;
  status: PropertyStatus;
  area: number;            // m²
  // Tin BE có thể chưa khai số phòng (null) → không bắt buộc, giao diện chỉ hiện khi có
  bedrooms?: number;
  bathrooms?: number;
  parking?: number;        // garage / parking slots
  floors?: number;
  direction?: string;      // "Đông", "Tây", "Nam", "Bắc", "Đông Nam", "Tây Nam", "Tây Bắc", "Đông Bắc"
  legalStatus?: string;    // "Sổ hồng", "Sổ đỏ", "Hợp đồng mua bán"
  economicRegion?: "north" | "central" | "south";
  city: string;
  district: string;
  ward?: string;
  address: string;
  lat: number;
  lng: number;
  // BE chưa có chức năng đánh giá
  rating?: number;          // e.g. 4.8, 4.9
  reviewCount?: number;
  projectedIrr?: string;   // e.g. "12.5%"
  estPayout?: string;      // e.g. "45 Triệu/tháng"
  progressFunded?: string; // e.g. "75%"
  images: string[];
  roomImages?: PropertyRoomImage[];
  thumbnailUrl: string;
  isFeatured: boolean;
  isPopular: boolean;
  isNew: boolean;
  posterType?: PosterType;  // "owner" (chính chủ), "broker" (môi giới), "developer" (chủ đầu tư)
  // Thông tin chủ trọ: BE chỉ trả ownerId, chưa có tên / SĐT / ảnh
  agentName?: string;
  agentPhone?: string;
  agentAvatar?: string;
  agentTitle?: string;
  postedAt: string;        // ISO date string
  viewCount?: number;       // BE chưa có
  amenities: string[];

  // ── Chỉ có khi tin lấy từ BE (features/properties/api/properties.api.ts) ──
  /** true: dữ liệu thật từ BE; giao diện hiện nhãn "BE chưa có" cho phần BE thiếu */
  fromBe?: boolean;
  ownerId?: string;
  /** Giá (VND) nguyên gốc */
  priceVnd?: number;
  /** Tiền cọc BE tự tính (10% giá thuê); null với tin bán */
  depositAmountVnd?: number | null;
  /** AVAILABLE | HELD | DEPOSITED | RENTED */
  beStatus?: "AVAILABLE" | "HELD" | "DEPOSITED" | "RENTED" | "HIDDEN";
  /** Nhãn loại theo BE: Phòng trọ / Căn hộ / Nhà nguyên căn */
  propertyTypeLabel?: string;
  cityId?: string;
  districtId?: string;
  /** Khoảng cách (m) khi tìm theo vị trí */
  distanceM?: number;
  /** Mã tiện ích BE (WIFI, PARKING...) */
  amenityCodes?: string[];
}

/** Loại BĐS theo BE (propertyType): ROOM → student_room, APARTMENT → apartment, HOUSE → house */
export const PROPERTY_TYPES_OPTIONS = [
  { value: "student_room", label: "Phòng trọ" },
  { value: "apartment", label: "Căn hộ" },
  { value: "house", label: "Nhà nguyên căn" },
];

export const PRICE_RANGES_BUY = [
  { label: "Dưới 2 tỷ", min: 0, max: 2 },
  { label: "2 – 5 tỷ", min: 2, max: 5 },
  { label: "5 – 10 tỷ", min: 5, max: 10 },
  { label: "10 – 20 tỷ", min: 10, max: 20 },
  { label: "Trên 20 tỷ", min: 20, max: 999 },
];

export const PRICE_RANGES_RENT = [
  { label: "Dưới 5 triệu (Sinh viên)", min: 0, max: 5 },
  { label: "5 – 10 triệu", min: 5, max: 10 },
  { label: "10 – 20 triệu", min: 10, max: 20 },
  { label: "20 – 40 triệu", min: 20, max: 40 },
  { label: "Trên 40 triệu", min: 40, max: 999 },
];
