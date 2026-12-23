// Kiểu dữ liệu đơn đặt cọc phía chủ trọ — chép theo DepositDto của service rental
// (BE/.../services/rental/src/rental/dto/deposit.dto.ts)

export type DepositStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'REFUND_REQUESTED'
  | 'REFUNDED'
  | 'RELEASED'
  | 'WITHDRAWN';

// Nút người gọi được bấm, BE tính theo vai trò + trạng thái. Chủ trọ chỉ có ACKNOWLEDGE, CONFIRM_MOVE_OUT
export type DepositAction =
  | 'CONFIRM_MOVE_IN'
  | 'REQUEST_REFUND'
  | 'ACKNOWLEDGE'
  | 'HAND_OVER'
  | 'REQUEST_MOVE_OUT'
  | 'CANCEL_MOVE_OUT'
  | 'CONFIRM_MOVE_OUT';

export type Deposit = {
  id: string;
  listingId: string;
  listingTitle: string;
  tenantId: string;
  ownerId: string;
  amountVnd: number;
  status: DepositStatus;
  paidAt: string | null;
  // Người thuê được yêu cầu hoàn 70% tới mốc này (48 giờ sau khi trả)
  refundDeadlineAt: string | null;
  // Mốc đơn được chốt nếu người thuê không xác nhận nhận phòng (tiền vẫn ở ví trung gian)
  autoReleaseAt: string | null;
  // Admin xác nhận đã nhận tiền cọc và báo chủ trọ
  adminConfirmedAt: string | null;
  sellerAcknowledgedAt: string | null;
  releasedAt: string | null;
  releaseTrigger: 'TENANT' | 'AUTO' | null;
  refundedAt: string | null;
  withdrawnAt: string | null;
  moveOutRequestedAt: string | null;
  movedOutAt: string | null;
  createdAt: string;
  allowedActions: DepositAction[];
};

// Hồ sơ công khai (identity GET /users/:id/public): tên + SĐT người thuê
export type PublicUser = {
  id: string;
  fullName: string;
  phone: string | null;
  role: 'TENANT' | 'LANDLORD' | 'ADMIN';
  createdAt: string;
};

// Vài trường của tin để vẽ ảnh + giá ở thẻ đơn (GET /listings/:id)
export type ListingBrief = {
  id: string;
  title: string;
  priceVnd: number;
  listingType: 'RENT' | 'SALE';
  images: { url: string; sortOrder: number }[];
};

// ───────────── Tin đăng của tôi — chép theo ListingDto / CreateListingDto của service listing ─────────────
export type ListingType = 'RENT' | 'SALE';
export type PropertyType = 'ROOM' | 'APARTMENT' | 'HOUSE';
export type ListingStatus = 'AVAILABLE' | 'HELD' | 'DEPOSITED' | 'RENTED' | 'HIDDEN';
export type ApprovalStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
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

export type MyListing = {
  id: string;
  ownerId: string;
  listingType: ListingType;
  title: string;
  description: string | null;
  propertyType: PropertyType;
  priceVnd: number;
  // Tin cho thuê: BE tự tính 10% giá thuê (null với tin bán)
  depositAmountVnd: number | null;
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
  approvalStatus: ApprovalStatus;
  rejectReason: string | null;
  images: { id: string; url: string; sortOrder: number }[];
  createdAt: string;
  updatedAt: string;
};

// Body POST /listings (PATCH gửi một phần, không có listingType). Không gửi depositAmountVnd: BE tự tính
export type ListingInput = {
  listingType: ListingType;
  title: string;
  description?: string;
  propertyType: PropertyType;
  priceVnd: number;
  areaM2: number;
  bedrooms?: number | null;
  bathrooms?: number | null;
  address: string;
  cityId: string;
  districtId: string;
  amenities: Amenity[];
  lat: number;
  lng: number;
};

export type City = { id: string; name: string };
export type District = { id: string; cityId: string; name: string };

// Lệnh rút gắn với 1 đơn (chỉ cần để biết đơn đã rút chưa) — WithdrawalDto của service payment
export type DepositWithdrawal = {
  id: string;
  depositId: string;
  amountVnd: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  ownerConfirmedAt: string | null;
  createdAt: string;
};
