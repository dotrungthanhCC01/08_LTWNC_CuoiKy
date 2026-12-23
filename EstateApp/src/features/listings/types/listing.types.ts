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

export type ListingSummary = {
  id: string;
  ownerId: string;
  listingType: ListingType;
  title: string;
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
  coverImageUrl: string | null;
  distanceM?: number;
  createdAt: string;
};

export type ListingImage = { id: string; url: string; sortOrder: number };

export type ListingDetail = Omit<ListingSummary, 'coverImageUrl' | 'distanceM'> & {
  description: string | null;
  images: ListingImage[];
  updatedAt: string;
};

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
  pageSize?: number;
};

export type ListingFilters = Omit<ListingSearchParams, 'page' | 'pageSize'> & {
  propertyType?: PropertyType;
  keyword?: string;
};

export type City = { id: string; name: string };
export type District = { id: string; cityId: string; name: string };

export type PublicOwner = {
  id: string;
  fullName: string;
  phone: string | null;
  role: 'TENANT' | 'LANDLORD' | 'ADMIN';
  createdAt: string;
};
