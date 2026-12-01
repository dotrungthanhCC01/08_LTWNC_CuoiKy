/**
 * Dữ liệu mẫu cho khu chủ trọ (Dashboard, Quản lý sản phẩm).
 * Tên trường bám theo BE (listing / rental / payment) để sau thay bằng API:
 *   sản phẩm      → GET /listings/mine
 *   đơn đặt cọc   → GET /deposits/mine        (rental — BE chưa có)
 *   lệnh rút      → GET /withdrawals/mine     (payment — BE chưa có)
 *   yêu cầu xem   → GET /viewings/mine        (rental — BE chưa có)
 */

export type ListingStatus = "AVAILABLE" | "HELD" | "DEPOSITED" | "RENTED" | "HIDDEN";
export type ApprovalStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED";
export type ListingKind = "ROOM" | "APARTMENT" | "HOUSE" | "STUDIO";

export interface LandlordListing {
  id: string;
  title: string;
  address: string;
  district: string;
  city: string;
  propertyType: ListingKind;
  priceVnd: number;
  depositAmountVnd: number;
  areaM2: number;
  bedrooms: number;
  bathrooms: number;
  status: ListingStatus;
  approvalStatus: ApprovalStatus;
  coverImageUrl: string;
  createdAt: string;
  /** Người thuê đang giữ chỗ / đã cọc / đang ở */
  tenantName?: string;
  /** Hành trình khách thuê trong 30 ngày */
  funnel: { saves: number; viewingRequests: number; viewed: number; deposits: number };
  /** Thay đổi so với kỳ trước (%) */
  trend: { saves: number; viewingRequests: number; viewed: number; deposits: number };
}

export interface DepositItem {
  id: string;
  listingId: string;
  listingTitle: string;
  tenantName: string;
  amountVnd: number;
  status: "PENDING_PAYMENT" | "PAID" | "RELEASED" | "REFUND_REQUESTED" | "WITHDRAWN";
  createdAt: string;
}

export interface ViewingItem {
  id: string;
  listingId: string;
  tenantName: string;
  note?: string;
  status: "REQUESTED" | "CONFIRMED" | "DECLINED" | "CANCELLED";
  createdAt: string;
}

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;

/** Ảnh kiến trúc villa trong suốt / tách nền cho phần đầu Dashboard (Ảnh 3) */
export const LANDLORD_HERO_CUTOUT = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80";

export const LANDLORD_LISTINGS: LandlordListing[] = [
  {
    id: "c0000000-0000-4000-8000-000000000001",
    title: "Phòng trọ gần BV Bạch Mai, có gác xép",
    address: "Ngõ 102 Bạch Mai",
    district: "Hai Bà Trưng",
    city: "Hà Nội",
    propertyType: "ROOM",
    priceVnd: 3_200_000,
    depositAmountVnd: 3_200_000,
    areaM2: 22,
    bedrooms: 1,
    bathrooms: 1,
    status: "DEPOSITED",
    approvalStatus: "APPROVED",
    coverImageUrl: img("photo-1502672260266-1c1ef2d93688"),
    createdAt: "2026-11-02T08:00:00Z",
    tenantName: "Phạm Minh Anh",
    funnel: { saves: 186, viewingRequests: 24, viewed: 11, deposits: 1 },
    trend: { saves: 18, viewingRequests: 12, viewed: 6, deposits: -9 },
  },
  {
    id: "c0000000-0000-4000-8000-000000000004",
    title: "Phòng gần ĐH Bách Khoa cho sinh viên",
    address: "Ngõ 40 Tạ Quang Bửu",
    district: "Hai Bà Trưng",
    city: "Hà Nội",
    propertyType: "ROOM",
    priceVnd: 2_800_000,
    depositAmountVnd: 2_800_000,
    areaM2: 18,
    bedrooms: 1,
    bathrooms: 1,
    status: "AVAILABLE",
    approvalStatus: "APPROVED",
    coverImageUrl: img("photo-1560448204-e02f11c3d0e2"),
    createdAt: "2026-11-08T08:00:00Z",
    funnel: { saves: 142, viewingRequests: 31, viewed: 9, deposits: 0 },
    trend: { saves: 24, viewingRequests: 8, viewed: -4, deposits: 0 },
  },
  {
    id: "c0000000-0000-4000-8000-000000000007",
    title: "Căn hộ mini Cầu Giấy, ban công thoáng",
    address: "Ngõ 175 Xuân Thủy",
    district: "Cầu Giấy",
    city: "Hà Nội",
    propertyType: "APARTMENT",
    priceVnd: 5_000_000,
    depositAmountVnd: 10_000_000,
    areaM2: 35,
    bedrooms: 1,
    bathrooms: 1,
    status: "RENTED",
    approvalStatus: "APPROVED",
    coverImageUrl: img("photo-1522708323590-d24dbb6b0267"),
    createdAt: "2026-10-20T08:00:00Z",
    tenantName: "Lê Hoàng Nam",
    funnel: { saves: 260, viewingRequests: 40, viewed: 18, deposits: 1 },
    trend: { saves: 6, viewingRequests: -3, viewed: 2, deposits: 0 },
  },
  {
    id: "c0000000-0000-4000-8000-000000000010",
    title: "Nhà nguyên căn 3 tầng Đống Đa",
    address: "Ngõ 68 Thái Hà",
    district: "Đống Đa",
    city: "Hà Nội",
    propertyType: "HOUSE",
    priceVnd: 14_000_000,
    depositAmountVnd: 28_000_000,
    areaM2: 90,
    bedrooms: 3,
    bathrooms: 3,
    status: "HELD",
    approvalStatus: "APPROVED",
    coverImageUrl: img("photo-1600585154340-be6161a56a0c"),
    createdAt: "2026-11-12T08:00:00Z",
    tenantName: "Ngô Thu Trang",
    funnel: { saves: 98, viewingRequests: 12, viewed: 6, deposits: 1 },
    trend: { saves: 30, viewingRequests: 20, viewed: 10, deposits: 100 },
  },
  {
    id: "c0000000-0000-4000-8000-000000000013",
    title: "Studio full nội thất gần hồ Hoàn Kiếm",
    address: "Phố Hàng Bông",
    district: "Hoàn Kiếm",
    city: "Hà Nội",
    propertyType: "STUDIO",
    priceVnd: 7_500_000,
    depositAmountVnd: 7_500_000,
    areaM2: 30,
    bedrooms: 1,
    bathrooms: 1,
    status: "AVAILABLE",
    approvalStatus: "APPROVED",
    coverImageUrl: img("photo-1586023492125-27b2c045efd7"),
    createdAt: "2026-11-15T08:00:00Z",
    funnel: { saves: 205, viewingRequests: 27, viewed: 13, deposits: 0 },
    trend: { saves: 12, viewingRequests: 15, viewed: 9, deposits: 0 },
  },
  {
    id: "c0000000-0000-4000-8000-000000000016",
    title: "Phòng khép kín ngã tư Vọng",
    address: "Ngõ 31 Giải Phóng",
    district: "Hai Bà Trưng",
    city: "Hà Nội",
    propertyType: "ROOM",
    priceVnd: 3_000_000,
    depositAmountVnd: 3_000_000,
    areaM2: 20,
    bedrooms: 1,
    bathrooms: 1,
    status: "AVAILABLE",
    approvalStatus: "PENDING_REVIEW",
    coverImageUrl: img("photo-1598928506311-c55ded91a20c"),
    createdAt: "2026-11-20T08:00:00Z",
    funnel: { saves: 65, viewingRequests: 14, viewed: 5, deposits: 0 },
    trend: { saves: 0, viewingRequests: 0, viewed: 0, deposits: 0 },
  },
  {
    id: "c0000000-0000-4000-8000-000000000019",
    title: "Nhà phố 4 tầng Thanh Xuân (kinh doanh)",
    address: "Ngõ 214 Nguyễn Trãi",
    district: "Thanh Xuân",
    city: "Hà Nội",
    propertyType: "HOUSE",
    priceVnd: 12_000_000,
    depositAmountVnd: 24_000_000,
    areaM2: 75,
    bedrooms: 3,
    bathrooms: 2,
    status: "HIDDEN",
    approvalStatus: "APPROVED",
    coverImageUrl: img("photo-1545324418-cc1a3fa10c00"),
    createdAt: "2026-10-05T08:00:00Z",
    funnel: { saves: 77, viewingRequests: 9, viewed: 4, deposits: 0 },
    trend: { saves: -8, viewingRequests: -12, viewed: -20, deposits: 0 },
  },
  {
    id: "c0000000-0000-4000-8000-000000000022",
    title: "Căn hộ dịch vụ Dịch Vọng Hậu",
    address: "Ngõ 86 Duy Tân",
    district: "Cầu Giấy",
    city: "Hà Nội",
    propertyType: "APARTMENT",
    priceVnd: 6_200_000,
    depositAmountVnd: 6_200_000,
    areaM2: 40,
    bedrooms: 1,
    bathrooms: 1,
    status: "RENTED",
    approvalStatus: "APPROVED",
    coverImageUrl: img("photo-1512917774080-9991f1c4c750"),
    createdAt: "2026-11-01T08:00:00Z",
    tenantName: "Nguyễn Thuỳ Dung",
    funnel: { saves: 195, viewingRequests: 28, viewed: 14, deposits: 1 },
    trend: { saves: 15, viewingRequests: 10, viewed: 5, deposits: 0 },
  },
  {
    id: "c0000000-0000-4000-8000-000000000025",
    title: "Phòng studio gác lửng Xã Đàn",
    address: "Ngõ 198 Xã Đàn",
    district: "Đống Đa",
    city: "Hà Nội",
    propertyType: "STUDIO",
    priceVnd: 4_500_000,
    depositAmountVnd: 4_500_000,
    areaM2: 26,
    bedrooms: 1,
    bathrooms: 1,
    status: "DEPOSITED",
    approvalStatus: "APPROVED",
    coverImageUrl: img("photo-1493809842364-78817add7ffb"),
    createdAt: "2026-11-10T08:00:00Z",
    tenantName: "Hoàng Minh Quân",
    funnel: { saves: 130, viewingRequests: 22, viewed: 8, deposits: 1 },
    trend: { saves: 20, viewingRequests: 14, viewed: 7, deposits: 50 },
  },
  {
    id: "c0000000-0000-4000-8000-000000000028",
    title: "Phòng trọ ban công ngõ Chùa Láng",
    address: "Ngõ 119 Chùa Láng",
    district: "Đống Đa",
    city: "Hà Nội",
    propertyType: "ROOM",
    priceVnd: 3_500_000,
    depositAmountVnd: 3_500_000,
    areaM2: 24,
    bedrooms: 1,
    bathrooms: 1,
    status: "AVAILABLE",
    approvalStatus: "APPROVED",
    coverImageUrl: img("photo-1595526114035-0d45ed16cfbf"),
    createdAt: "2026-11-18T08:00:00Z",
    funnel: { saves: 110, viewingRequests: 19, viewed: 7, deposits: 0 },
    trend: { saves: 10, viewingRequests: 5, viewed: 2, deposits: 0 },
  },
  {
    id: "c0000000-0000-4000-8000-000000000031",
    title: "Căn hộ 2 phòng ngủ Times City",
    address: "458 Minh Khai",
    district: "Hai Bà Trưng",
    city: "Hà Nội",
    propertyType: "APARTMENT",
    priceVnd: 15_000_000,
    depositAmountVnd: 30_000_000,
    areaM2: 82,
    bedrooms: 2,
    bathrooms: 2,
    status: "RENTED",
    approvalStatus: "APPROVED",
    coverImageUrl: img("photo-1545324418-cc1a3fa10c00"),
    createdAt: "2026-10-15T08:00:00Z",
    tenantName: "Vũ Trọng Nam",
    funnel: { saves: 310, viewingRequests: 48, viewed: 22, deposits: 1 },
    trend: { saves: 8, viewingRequests: 6, viewed: 4, deposits: 0 },
  },
  {
    id: "c0000000-0000-4000-8000-000000000034",
    title: "Nhà phố 3 tầng Hoàng Cầu, ô tô đỗ cửa",
    address: "Ngõ 36 Hoàng Cầu",
    district: "Đống Đa",
    city: "Hà Nội",
    propertyType: "HOUSE",
    priceVnd: 18_000_000,
    depositAmountVnd: 36_000_000,
    areaM2: 95,
    bedrooms: 4,
    bathrooms: 3,
    status: "AVAILABLE",
    approvalStatus: "APPROVED",
    coverImageUrl: img("photo-1512917774080-9991f1c4c750"),
    createdAt: "2026-11-19T08:00:00Z",
    funnel: { saves: 145, viewingRequests: 16, viewed: 5, deposits: 0 },
    trend: { saves: 25, viewingRequests: 12, viewed: 4, deposits: 0 },
  },
];

export const LANDLORD_DEPOSITS: DepositItem[] = [
  { id: "d1", listingId: "c0000000-0000-4000-8000-000000000010", listingTitle: "Nhà nguyên căn 3 tầng Đống Đa", tenantName: "Ngô Thu Trang", amountVnd: 28_000_000, status: "PENDING_PAYMENT", createdAt: "2026-11-21T07:40:00Z" },
  { id: "d2", listingId: "c0000000-0000-4000-8000-000000000001", listingTitle: "Phòng trọ gần BV Bạch Mai, có gác xép", tenantName: "Phạm Minh Anh", amountVnd: 3_200_000, status: "PAID", createdAt: "2026-11-19T10:15:00Z" },
  { id: "d3", listingId: "c0000000-0000-4000-8000-000000000007", listingTitle: "Căn hộ mini Cầu Giấy, ban công thoáng", tenantName: "Lê Hoàng Nam", amountVnd: 10_000_000, status: "RELEASED", createdAt: "2026-11-03T09:00:00Z" },
  { id: "d4", listingId: "c0000000-0000-4000-8000-000000000013", listingTitle: "Studio full nội thất gần hồ Hoàn Kiếm", tenantName: "Đỗ Khánh Linh", amountVnd: 7_500_000, status: "REFUND_REQUESTED", createdAt: "2026-10-28T14:20:00Z" },
  { id: "d5", listingId: "c0000000-0000-4000-8000-000000000004", listingTitle: "Phòng gần ĐH Bách Khoa cho sinh viên", tenantName: "Vũ Đức Huy", amountVnd: 2_800_000, status: "WITHDRAWN", createdAt: "2026-10-10T08:30:00Z" },
];

export const LANDLORD_VIEWINGS: ViewingItem[] = [
  { id: "v1", listingId: "c0000000-0000-4000-8000-000000000004", tenantName: "Trần Bảo Ngọc", note: "Em muốn xem tối thứ 6, 18:30", status: "REQUESTED", createdAt: "2026-11-21T06:00:00Z" },
  { id: "v2", listingId: "c0000000-0000-4000-8000-000000000001", tenantName: "Nguyễn Gia Bảo", note: "Đến xem phòng trực tiếp", status: "CONFIRMED", createdAt: "2026-11-19T11:00:00Z" },
  { id: "v3", listingId: "c0000000-0000-4000-8000-000000000013", tenantName: "Hoàng Mai Chi", note: "Đi 2 người vào chiều mai", status: "REQUESTED", createdAt: "2026-11-20T09:30:00Z" },
  { id: "v4", listingId: "c0000000-0000-4000-8000-000000000028", tenantName: "Đặng Tiến Dũng", note: "Sinh viên ĐH Ngoại Thương", status: "CONFIRMED", createdAt: "2026-11-15T13:00:00Z" },
  { id: "v5", listingId: "c0000000-0000-4000-8000-000000000010", tenantName: "Ngô Thu Trang", note: "Hộ gia đình thuê lâu dài", status: "CONFIRMED", createdAt: "2026-11-18T16:00:00Z" },
];

/** Tiền đã rút về tài khoản theo tháng (VND) — mới nhất trước */
export const LANDLORD_WITHDRAWALS_BY_MONTH = [
  { month: "11/2026", amountVnd: 12_800_000 },
  { month: "10/2026", amountVnd: 9_600_000 },
  { month: "09/2026", amountVnd: 7_400_000 },
  { month: "08/2026", amountVnd: 6_700_000 },
  { month: "07/2026", amountVnd: 5_200_000 },
  { month: "06/2026", amountVnd: 4_800_000 },
];

// ─── Nhãn tiếng Việt, màu sắc, định dạng theo dữ liệu web ─────────────────────
export const TYPE_LABEL: Record<ListingKind, string> = {
  ROOM: "Trọ sinh viên / Phòng trọ",
  APARTMENT: "Căn hộ dịch vụ",
  HOUSE: "Nhà phố / Nhà riêng",
  STUDIO: "Studio mini",
};

export const STATUS_META: Record<ListingStatus, { label: string; cls: string }> = {
  AVAILABLE: { label: "Còn trống", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300" },
  HELD: { label: "Đang giữ chỗ", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300" },
  DEPOSITED: { label: "Đã đặt cọc", cls: "bg-violet-100 text-violet-800 dark:bg-violet-950/50 dark:text-violet-300" },
  RENTED: { label: "Đã cho thuê", cls: "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" },
  HIDDEN: { label: "Đang ẩn", cls: "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400" },
};

export const APPROVAL_META: Record<ApprovalStatus, { label: string; cls: string }> = {
  PENDING_REVIEW: { label: "Chờ duyệt", cls: "bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300" },
  APPROVED: { label: "Đã duyệt", cls: "" },
  REJECTED: { label: "Bị từ chối", cls: "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300" },
};

export const DEPOSIT_META: Record<DepositItem["status"], { label: string; cls: string }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300" },
  PAID: { label: "Đã cọc", cls: "bg-violet-100 text-violet-800 dark:bg-violet-950/50 dark:text-violet-300" },
  RELEASED: { label: "Chờ rút", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300" },
  REFUND_REQUESTED: { label: "Yêu cầu hoàn", cls: "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300" },
  WITHDRAWN: { label: "Đã rút", cls: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" },
};

export const formatVnd = (n: number) => n.toLocaleString("vi-VN");
export const formatMillion = (n: number) =>
  `${(n / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tr`;
