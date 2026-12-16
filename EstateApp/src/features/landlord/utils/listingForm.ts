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
import type { Tone } from '../../../shared/components/StatusBadge';
import {
  Amenity,
  ApprovalStatus,
  ListingInput,
  ListingStatus,
  ListingType,
  MyListing,
  PropertyType,
} from '../types/landlord.types';

// Nhãn tiếng Việt cho mã của BE (cùng bảng với listings/utils/listingLabels.ts và web)
export const LISTING_TYPE_LABEL: Record<ListingType, string> = {
  RENT: 'Cho thuê',
  SALE: 'Cần bán',
};
export const PROPERTY_TYPE_LABEL: Record<PropertyType, string> = {
  ROOM: 'Phòng trọ',
  APARTMENT: 'Căn hộ',
  HOUSE: 'Nhà nguyên căn',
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

// Trạng thái tin + trạng thái duyệt (tone theo bộ màu chung)
export const LISTING_STATUS_META: Record<
  ListingStatus,
  { label: string; tone: Tone }
> = {
  AVAILABLE: { label: 'Còn trống', tone: 'success' },
  HELD: { label: 'Đang giữ chỗ', tone: 'warning' },
  DEPOSITED: { label: 'Đã đặt cọc', tone: 'info' },
  RENTED: { label: 'Đang cho thuê', tone: 'info' },
  HIDDEN: { label: 'Tạm ẩn', tone: 'neutral' },
};
export const APPROVAL_META: Record<
  ApprovalStatus,
  { label: string; tone: Tone }
> = {
  PENDING_REVIEW: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  REJECTED: { label: 'Bị từ chối', tone: 'danger' },
};

// Giống BE (listing-deposit.rules.ts): cọc = 10% giá thuê, làm tròn tới 1.000 đ; giá thuê tối thiểu 500.000 đ
export const MIN_RENT_PRICE_VND = 500_000;
export const depositOf = (priceVnd: number) =>
  Math.round(priceVnd / 10_000) * 1_000;
export const MAX_IMAGES = 10;

// Sửa các trường này ở tin ĐÃ DUYỆT → tin về Chờ duyệt (listing-edit.rules.ts). Thêm ảnh cũng vậy.
export const REVIEW_FIELDS = [
  'title',
  'description',
  'propertyType',
  'address',
  'cityId',
  'districtId',
  'lat',
  'lng',
];

// ── Form: giữ số dưới dạng chuỗi để gõ thoải mái, đổi sang số khi gửi ──
export type ListingFormState = {
  listingType: ListingType;
  title: string;
  description: string;
  propertyType: PropertyType;
  price: string;
  area: string;
  bedrooms: string;
  bathrooms: string;
  address: string;
  cityId: string;
  districtId: string;
  amenities: Amenity[];
  lat: number | null;
  lng: number | null;
};

export const emptyForm: ListingFormState = {
  listingType: 'RENT',
  title: '',
  description: '',
  propertyType: 'ROOM',
  price: '',
  area: '',
  bedrooms: '',
  bathrooms: '',
  address: '',
  cityId: '',
  districtId: '',
  amenities: [],
  lat: null,
  lng: null,
};

export const formOf = (l: MyListing): ListingFormState => ({
  listingType: l.listingType,
  title: l.title,
  description: l.description ?? '',
  propertyType: l.propertyType,
  price: String(l.priceVnd),
  area: String(l.areaM2),
  bedrooms: l.bedrooms == null ? '' : String(l.bedrooms),
  bathrooms: l.bathrooms == null ? '' : String(l.bathrooms),
  address: l.address ?? '',
  cityId: l.cityId,
  districtId: l.districtId,
  amenities: l.amenities,
  lat: l.lat,
  lng: l.lng,
});

const digits = (s: string) => Number(s.replace(/\D/g, ''));
const decimal = (s: string) => Number(s.replace(',', '.'));
const optionalInt = (s: string) => (s.trim() === '' ? null : digits(s));

// Hiện số tiền đang gõ: "3500000" → "3.500.000"
export const groupDigits = (s: string) => {
  const n = s.replace(/\D/g, '');
  return n ? Number(n).toLocaleString('vi-VN') : '';
};

// Kiểm tra giống DTO của BE → báo lỗi ngay ở ô nhập, khỏi chờ 400
export const validateForm = (
  f: ListingFormState,
  imageCount: number,
  isCreate: boolean,
) => {
  const e: Partial<Record<keyof ListingFormState | 'images', string>> = {};
  const title = f.title.trim();
  if (title.length < 5 || title.length > 200) e.title = 'Tiêu đề 5–200 ký tự';
  if (f.description.length > 5000) e.description = 'Mô tả tối đa 5.000 ký tự';
  const price = digits(f.price);
  if (!price) e.price = 'Nhập giá';
  else if (f.listingType === 'RENT' && price < MIN_RENT_PRICE_VND)
    e.price = 'Giá thuê tối thiểu 500.000 đ';
  const area = decimal(f.area);
  if (!(area > 0) || area > 999999.99) e.area = 'Diện tích không hợp lệ';
  for (const k of ['bedrooms', 'bathrooms'] as const) {
    const v = optionalInt(f[k]);
    if (v != null && (v < 0 || v > 50)) e[k] = '0–50';
  }
  if (!f.address.trim()) e.address = 'Nhập địa chỉ cụ thể';
  if (!f.cityId) e.cityId = 'Chọn tỉnh / thành';
  if (!f.districtId) e.districtId = 'Chọn quận / huyện';
  if (f.lat == null || f.lng == null) e.lat = 'Chọn vị trí trên bản đồ';
  if (isCreate && imageCount === 0) e.images = 'Thêm ít nhất 1 ảnh';
  return e;
};

export const toInput = (f: ListingFormState): ListingInput => ({
  listingType: f.listingType,
  title: f.title.trim(),
  description: f.description.trim() || undefined,
  propertyType: f.propertyType,
  priceVnd: digits(f.price),
  areaM2: Math.round(decimal(f.area) * 100) / 100,
  bedrooms: optionalInt(f.bedrooms),
  bathrooms: optionalInt(f.bathrooms),
  address: f.address.trim(),
  cityId: f.cityId,
  districtId: f.districtId,
  amenities: f.amenities,
  lat: Number(f.lat!.toFixed(6)),
  lng: Number(f.lng!.toFixed(6)),
});

// Chỉ gửi trường đổi (giống web). BE bắt cặp: đổi tỉnh/quận gửi cả hai, đổi toạ độ gửi cả lat + lng
export const diffForUpdate = (l: MyListing, f: ListingFormState) => {
  const next = toInput(f);
  const patch: Partial<Omit<ListingInput, 'listingType'>> = {};
  const set = <K extends keyof typeof patch>(k: K, v: (typeof patch)[K]) => {
    patch[k] = v;
  };
  if (next.title !== l.title) set('title', next.title);
  if ((next.description ?? '') !== (l.description ?? ''))
    set('description', next.description ?? '');
  if (next.propertyType !== l.propertyType)
    set('propertyType', next.propertyType);
  if (next.priceVnd !== l.priceVnd) set('priceVnd', next.priceVnd);
  if (next.areaM2 !== l.areaM2) set('areaM2', next.areaM2);
  if (next.bedrooms !== l.bedrooms) set('bedrooms', next.bedrooms);
  if (next.bathrooms !== l.bathrooms) set('bathrooms', next.bathrooms);
  if (next.address !== (l.address ?? '')) set('address', next.address);
  if (next.cityId !== l.cityId || next.districtId !== l.districtId) {
    set('cityId', next.cityId);
    set('districtId', next.districtId);
  }
  if ([...next.amenities].sort().join() !== [...l.amenities].sort().join())
    set('amenities', next.amenities);
  if (next.lat !== l.lat || next.lng !== l.lng) {
    set('lat', next.lat);
    set('lng', next.lng);
  }
  return patch;
};

// Lưu bản sửa này có làm tin đã duyệt quay về Chờ duyệt không
export const willResubmit = (
  l: MyListing,
  patch: object,
  addingImages: boolean,
) =>
  l.approvalStatus === 'REJECTED' ||
  (l.approvalStatus === 'APPROVED' &&
    (addingImages || Object.keys(patch).some(k => REVIEW_FIELDS.includes(k))));
