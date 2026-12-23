import {
  AirVent,
  ArrowUpDown,
  Bath,
  CarFront,
  Flame,
  LucideIcon,
  PawPrint,
  Refrigerator,
  Sofa,
  Sun,
  WashingMachine,
  Wifi,
} from 'lucide-react-native';
import {
  Amenity,
  ListingStatus,
  ListingSummary,
  ListingType,
  PropertyType,
  SearchSort,
} from '../types/listing.types';

export const LISTING_TYPE_LABEL: Record<ListingType, string> = {
  RENT: 'Cho thuê',
  SALE: 'Đang bán',
};

export const PROPERTY_TYPE_LABEL: Record<PropertyType, string> = {
  ROOM: 'Phòng trọ',
  APARTMENT: 'Căn hộ',
  HOUSE: 'Nhà nguyên căn',
};

export const STATUS_LABEL: Record<ListingStatus, string> = {
  AVAILABLE: 'Còn trống',
  HELD: 'Đang giữ chỗ',
  DEPOSITED: 'Đã đặt cọc',
  RENTED: 'Đã cho thuê',
  HIDDEN: 'Tạm ẩn',
};

export const SORT_LABEL: Record<Exclude<SearchSort, 'distance'>, string> = {
  newest: 'Mới nhất',
  price_asc: 'Giá thấp → cao',
  price_desc: 'Giá cao → thấp',
};

export const AMENITIES: { code: Amenity; label: string; icon: LucideIcon }[] = [
  { code: 'AIR_CONDITIONER', label: 'Điều hòa', icon: AirVent },
  { code: 'WATER_HEATER', label: 'Nóng lạnh', icon: Flame },
  { code: 'WASHING_MACHINE', label: 'Máy giặt', icon: WashingMachine },
  { code: 'FRIDGE', label: 'Tủ lạnh', icon: Refrigerator },
  { code: 'WIFI', label: 'Wifi', icon: Wifi },
  { code: 'PARKING', label: 'Chỗ để xe', icon: CarFront },
  { code: 'ELEVATOR', label: 'Thang máy', icon: ArrowUpDown },
  { code: 'PRIVATE_BATHROOM', label: 'WC riêng', icon: Bath },
  { code: 'BALCONY', label: 'Ban công', icon: Sun },
  { code: 'FURNISHED', label: 'Đầy đủ nội thất', icon: Sofa },
  { code: 'PET_ALLOWED', label: 'Nuôi thú cưng', icon: PawPrint },
];

export const formatVnd = (vnd: number) => {
  const fmt = (n: number) =>
    n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  if (vnd >= 1_000_000_000) return `${fmt(vnd / 1_000_000_000)} tỷ`;
  if (vnd >= 1_000_000) return `${fmt(vnd / 1_000_000)} triệu`;
  if (vnd >= 1_000) return `${fmt(vnd / 1_000)} nghìn`;
  return `${fmt(vnd)} đ`;
};

export const formatPriceShort = (vnd: number) => {
  const fmt = (n: number, digits: number) =>
    n.toLocaleString('vi-VN', { maximumFractionDigits: digits });
  if (vnd >= 1_000_000_000) return `${fmt(vnd / 1_000_000_000, 2)} tỷ`;
  if (vnd >= 1_000_000) return `${fmt(vnd / 1_000_000, 1)} tr`;
  return `${vnd.toLocaleString('vi-VN')} đ`;
};

export const formatListingPrice = (l: Pick<ListingSummary, 'priceVnd' | 'listingType'>) =>
  `${formatVnd(l.priceVnd)}${l.listingType === 'RENT' ? '/tháng' : ''}`;

export const formatArea = (m2: number) =>
  `${m2.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} m²`;
