export type DepositStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'REFUND_REQUESTED'
  | 'REFUNDED'
  | 'RELEASED'
  | 'WITHDRAWN';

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
  refundDeadlineAt: string | null;
  autoReleaseAt: string | null;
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

export type PublicUser = {
  id: string;
  fullName: string;
  phone: string | null;
  role: 'TENANT' | 'LANDLORD' | 'ADMIN';
  createdAt: string;
};

export type ListingBrief = {
  id: string;
  title: string;
  priceVnd: number;
  listingType: 'RENT' | 'SALE';
  images: { url: string; sortOrder: number }[];
};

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

export type DepositWithdrawal = {
  id: string;
  depositId: string;
  amountVnd: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  reason: string | null;
  processedAt: string | null;
  ownerConfirmedAt: string | null;
  receiptUrl?: string | null;
  createdAt: string;
};
