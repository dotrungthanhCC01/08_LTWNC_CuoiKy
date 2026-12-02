"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRequireAuth } from "@/features/auth/context/AuthPromptContext";
import { useFavorites } from "@/features/favorites/context/FavoritesContext";
import { DepositButton } from "@/features/deposits/components/DepositButton";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useListing } from "@/features/listings/api/listings.api";
import { useOpenConversation } from "@/features/chat/api/chat.api";
import { canDeposit } from "@/features/deposits/utils";
import {
  MapPin,
  Bed,
  Bath,
  Maximize2,
  Heart,
  Share2,
  Phone,
  MessageCircle,
  CalendarDays,
  CheckCircle,
  Star,
  ArrowLeft,
  Car,
  ShieldCheck,
  Wifi,
  Eye,
  X,
  Dumbbell,
  Waves,
  Armchair,
  Train,
  Lock,
  TreePine,
  Flame,
  Calculator,
  Grid,
  Check,
} from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MOCK_PROPERTIES } from "@/features/properties/data/mockProperties";
import { listLabel, useLastListUrl } from "@/features/properties/lib/listReturn";
import { pricePerM2Label } from "@/features/properties/api/properties.api";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { Loader2, AlertCircle, UserRound, ChevronLeft, ChevronRight } from "lucide-react";
import { AMENITY_LABEL, BE_AMENITIES, isListingId, type BeAmenity } from "@/features/listings/api/listings.api";
import {
  AirVent,
  ArrowUpDown,
  Fence,
  PawPrint,
  Refrigerator,
  ShowerHead,
  WashingMachine,
  type LucideIcon,
} from "lucide-react";

/** Icon cho 11 mã tiện ích của BE */
const BE_AMENITY_ICON: Record<BeAmenity, LucideIcon> = {
  AIR_CONDITIONER: AirVent,
  WATER_HEATER: ShowerHead,
  WASHING_MACHINE: WashingMachine,
  FRIDGE: Refrigerator,
  WIFI: Wifi,
  PARKING: Car,
  ELEVATOR: ArrowUpDown,
  PRIVATE_BATHROOM: Bath,
  BALCONY: Fence,
  FURNISHED: Armchair,
  PET_ALLOWED: PawPrint,
};
import { BE_STATUS_BADGE, imgFallback, useBeProperty, useSimilarProperties } from "@/features/properties/api/properties.api";
import { BeMissing, IllustrativeBadge } from "@/components/common/BeMissing";
import { api, getErrorMessage } from "@/lib/axios";
import { toast, toastError } from "@/lib/toast";

// Fix Leaflet marker icons in Vite
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Helper map icons for amenities
const getAmenityIcon = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes("bơi") || n.includes("nước") || n.includes("hồ")) return Waves;
  if (n.includes("gym") || n.includes("yoga") || n.includes("thể thao")) return Dumbbell;
  if (n.includes("wifi") || n.includes("internet") || n.includes("mạng")) return Wifi;
  if (n.includes("nội thất") || n.includes("sofa")) return Armchair;
  if (n.includes("metro") || n.includes("xe buýt") || n.includes("trạm")) return Train;
  if (n.includes("bảo vệ") || n.includes("camera") || n.includes("an ninh")) return ShieldCheck;
  if (n.includes("khóa") || n.includes("smart") || n.includes("vân tay")) return Lock;
  if (n.includes("vườn") || n.includes("công viên") || n.includes("sinh thái")) return TreePine;
  if (n.includes("bbq") || n.includes("nướng") || n.includes("onsen")) return Flame;
  if (n.includes("view") || n.includes("tầm nhìn")) return Eye;
  return CheckCircle;
};

// Số tiền VND → { value, unit } gọn theo độ lớn (tỷ / triệu / nghìn)
const splitVndShort = (vnd: number): { value: string; unit: string } => {
  const fmt = (n: number, digits: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: digits });
  if (!Number.isFinite(vnd) || vnd <= 0) return { value: "0", unit: "đ" };
  if (vnd >= 1e9) return { value: fmt(vnd / 1e9, 2), unit: "Tỷ" };
  if (vnd >= 1e6) return { value: fmt(vnd / 1e6, 1), unit: "Tr" };
  if (vnd >= 1e3) return { value: fmt(vnd / 1e3, 0), unit: "Nghìn" };
  return { value: fmt(vnd, 0), unit: "đ" };
};
const formatVndShort = (vnd: number) => {
  const { value, unit } = splitVndShort(vnd);
  return `${value} ${unit}`;
};

export const PropertyDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  // URL danh sách vừa xem (kèm bộ lọc, số trang) để quay lại đúng chỗ
  const lastListUrl = useLastListUrl();
  const { requireAuth } = useRequireAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const liked = isFavorite(id);
  const [showPhone, setShowPhone] = useState(false);
  const [scheduleSent, setScheduleSent] = useState(false);

  // Chat với chủ trọ: chỉ tin thật của BE (id UUID) mới có chủ trọ thật (ownerId); tin mẫu thì báo chưa nhắn được
  const { user } = useAuth();
  const { data: realListing } = useListing(id);
  const openChat = useOpenConversation();
  const [chatNote, setChatNote] = useState<string | null>(null);
  const chatPath = user?.role === "landlord" ? "/landlord/chat" : "/messages";
  const startChat = () => {
    setChatNote(null);
    if (!realListing) {
      setChatNote("Tin mẫu chưa có chủ trọ thật trên hệ thống nên chưa nhắn tin được.");
      return;
    }
    if (realListing.ownerId === user?.id) {
      router.push(chatPath);
      return;
    }
    // Mỗi cặp người thuê – chủ trọ một hội thoại (không gửi listingId); phòng đang hỏi đi qua ?listing=,
    // trang chat gửi kèm thẻ tin đó với tin nhắn đầu tiên
    openChat.mutate(
      { type: "TENANT_LANDLORD", participantId: realListing.ownerId },
      {
        onSuccess: (c) => router.push(`${chatPath}?c=${c.id}&listing=${realListing.id}`),
        onError: (err) => setChatNote(getErrorMessage(err)),
      },
    );
  };

  // Lightbox: danh sách ảnh đang xem + vị trí hiện tại (có nút chuyển ảnh)
  const [lightbox, setLightbox] = useState<{ images: { url: string; title: string }[]; index: number } | null>(null);
  const closeLightbox = () => setLightbox(null);
  const stepLightbox = (delta: number) =>
    setLightbox((lb) => (lb ? { ...lb, index: (lb.index + delta + lb.images.length) % lb.images.length } : lb));

  // Phím ← → để chuyển ảnh, Esc để đóng
  const lightboxActive = lightbox !== null;
  useEffect(() => {
    if (!lightboxActive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      else if (e.key === "ArrowRight")
        setLightbox((lb) => (lb ? { ...lb, index: (lb.index + 1) % lb.images.length } : lb));
      else if (e.key === "ArrowLeft")
        setLightbox((lb) => (lb ? { ...lb, index: (lb.index - 1 + lb.images.length) % lb.images.length } : lb));
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxActive]);

  // Mortgage Calculator State
  const [loanYears, setLoanYears] = useState(15);
  const [loanPercent, setLoanPercent] = useState(70);

  // id dạng UUID → tin thật từ BE (GET /listings/:id); id cũ ("1", "2"...) → dữ liệu mẫu
  const isBeId = !!id && isListingId(id);
  const beQuery = useBeProperty(id);
  const similarQuery = useSimilarProperties(beQuery.data);

  // Đặt lịch xem: POST /viewings (chỉ người thuê; chủ trọ trả 403)
  const createViewing = useMutation({
    mutationFn: (listingId: string) => api.post("/viewings", { listingId }),
    onSuccess: () => {
      setScheduleSent(true);
      toast.success("Đã gửi yêu cầu xem nhà", { description: "Chủ trọ sẽ phản hồi trong mục Lịch xem của bạn." });
    },
    onError: (err) => toastError(err, "Không gửi được yêu cầu xem nhà"),
  });

  if (isBeId && (beQuery.isLoading || beQuery.isError || !beQuery.data)) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-center">
        {beQuery.isLoading ? (
          <>
            <Loader2 className="w-7 h-7 animate-spin text-zinc-400" />
            <p className="text-[13px] text-zinc-400">Đang tải tin đăng…</p>
          </>
        ) : (
          <>
            <AlertCircle className="w-8 h-8 text-rose-500" />
            <p className="text-[15px] font-bold">Không tải được tin đăng</p>
            <p className="text-[13px] text-zinc-500 max-w-sm">{getErrorMessage(beQuery.error)}</p>
            <Link href={lastListUrl ?? "/properties"}>
              <Button variant="outline" className="rounded-full mt-2">Về danh sách</Button>
            </Link>
          </>
        )}
      </div>
    );
  }

  const property = isBeId ? beQuery.data! : (MOCK_PROPERTIES.find((p) => p.id === id) ?? MOCK_PROPERTIES[0]);
  const fromBe = !!property.fromBe;
  const listHref = lastListUrl ?? `/properties?type=${property.listingType}`;
  const goBack = () => (window.history.length > 1 ? router.back() : router.push(listHref));
  const similarProperties = fromBe
    ? (similarQuery.data ?? [])
    : MOCK_PROPERTIES.filter((p) => p.id !== property.id).slice(0, 3);

  const allImages = property.images.length > 0 ? property.images : [property.thumbnailUrl];

  // Dự toán vay (chỉ tin bán) — tính theo VND thật: tin BE dùng priceVnd, dữ liệu mẫu giá tính bằng tỷ
  const priceVnd = property.priceVnd ?? property.price * 1e9;
  const loanAmountVnd = priceVnd * (loanPercent / 100);
  const monthlyRate = 0.08 / 12; // 8% / năm
  const totalMonths = loanYears * 12;
  const monthlyPaymentVnd =
    (loanAmountVnd * monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) /
    (Math.pow(1 + monthlyRate, totalMonths) - 1);
  const loanLabel = formatVndShort(loanAmountVnd);
  const monthly = splitVndShort(monthlyPaymentVnd);

  const galleryImages = allImages.map((url, i) => ({
    url,
    title: i === 0 ? property.title : `${property.title} — Ảnh ${i + 1}`,
  }));
  const openLightbox = (images: { url: string; title: string }[], index = 0) => setLightbox({ images, index });
  const openGallery = (index = 0) => openLightbox(galleryImages, index);
  const subImages = allImages.slice(1, 5);
  const hiddenCount = allImages.length - 1 - subImages.length;

  return (
    <div className="min-h-screen bg-[#F9F8F6] dark:bg-[#0c0c0e] text-zinc-900 dark:text-zinc-100 pt-2 pb-24">

      {/* ── Top Breadcrumbs Bar ── */}
      <div className="bg-white/90 dark:bg-[#151518]/90 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl px-6 py-3 sticky top-2 z-30 shadow-xs mb-4">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 text-[13px] text-zinc-400 min-w-0">
            <button
              type="button"
              onClick={goBack}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors flex items-center gap-1.5 font-medium shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Quay lại
            </button>
            <span>/</span>
            <Link
              href={listHref}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors font-medium shrink-0"
            >
              {listLabel(listHref)}
            </Link>
            <span>/</span>
            <span className="text-zinc-700 dark:text-zinc-200 font-semibold truncate max-w-[240px] sm:max-w-md">
              {property.title}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleFavorite(id)}
              aria-label={liked ? "Bỏ lưu" : "Lưu BĐS"}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all ${
                liked
                  ? "border-rose-300 bg-rose-50 text-rose-500 dark:bg-rose-950/30"
                  : "border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-rose-500"
              }`}
            >
              <Heart className={`w-4.5 h-4.5 ${liked ? "fill-rose-500" : ""}`} />
            </button>
            <button
              onClick={() => {
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(window.location.href);
                  alert("Đã sao chép liên kết BĐS!");
                }
              }}
              className="w-9 h-9 rounded-full border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center transition-all"
              title="Chia sẻ"
            >
              <Share2 className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-6">

        {/* ══════════════════════════════════════════════════════════
            GRID GALLERY (Airbnb / Booking Professional Style - Sắc nét & Bao quát)
        ══════════════════════════════════════════════════════════ */}
        <div className="relative rounded-3xl overflow-hidden mb-8 shadow-md grid grid-cols-1 grid-rows-1 md:grid-cols-4 gap-2 h-[340px] sm:h-[420px] bg-zinc-900">
          {/* Ảnh lớn (2 cột trái) */}
          <div
            onClick={() => openGallery(0)}
            className={`${allImages.length > 1 ? "md:col-span-2" : "md:col-span-4"} relative h-full min-h-0 group overflow-hidden cursor-pointer bg-zinc-800`}
          >
            <img
              onError={imgFallback}
              src={allImages[0]}
              alt={property.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          <IllustrativeBadge show={property.illustrativeImages} className="bottom-4 left-4 text-[12px] px-2.5 py-1" />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors" />
          </div>

          {/* Ảnh phụ (2 cột phải) — hàng/cột cố định để các ô luôn đều nhau dù ảnh gốc khác tỉ lệ */}
          {subImages.length > 0 && (
            <div
              className={`hidden md:grid md:col-span-2 gap-2 h-full min-h-0 ${
                subImages.length === 1
                  ? "grid-cols-1 grid-rows-1"
                  : subImages.length === 2
                    ? "grid-cols-1 grid-rows-2"
                    : "grid-cols-2 grid-rows-2"
              }`}
            >
              {subImages.map((imgUrl, idx) => {
                const isLast = idx === subImages.length - 1;
                return (
                  <div
                    key={idx}
                    onClick={() => openGallery(idx + 1)}
                    className={`relative min-h-0 group overflow-hidden cursor-pointer bg-zinc-800 ${
                      subImages.length === 3 && idx === 0 ? "col-span-2" : ""
                    }`}
                  >
                    <img
                      onError={imgFallback}
                      src={imgUrl}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors" />
                    {/* Ô cuối: phủ nút xem toàn bộ ảnh */}
                    {isLast && (
                      <div className="absolute inset-0 bg-black/50 group-hover:bg-black/65 transition-colors flex flex-col items-center justify-center gap-1 text-white">
                        {hiddenCount > 0 && <span className="text-2xl font-black leading-none">+{hiddenCount}</span>}
                        <span className="flex items-center gap-1.5 text-[13px] font-bold">
                          <Grid className="w-4 h-4" />
                          Xem tất cả ảnh ({allImages.length})
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Màn nhỏ không có lưới ảnh phụ → chỉ báo số ảnh, bấm ảnh lớn để xem */}
          {allImages.length > 1 && (
            <span className="md:hidden pointer-events-none absolute bottom-4 right-4 px-3 py-1.5 rounded-full bg-black/60 text-white text-[12px] font-bold flex items-center gap-1.5">
              <Grid className="w-3.5 h-3.5" /> {allImages.length} ảnh
            </span>
          )}
        </div>

        {/* ══════════════════════════════════════════════════════════
            MAIN CONTENT AREA
        ══════════════════════════════════════════════════════════ */}
        <div className="flex flex-col lg:flex-row gap-10 items-start">

          {/* ── Left Column ── */}
          <div className="flex-1 min-w-0 flex flex-col gap-8">

            {/* Title & Rating Header */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-white">
                  {property.title}
                </h1>

                {/* Rating Badge */}
                {property.rating != null ? (
                  <div className="flex items-center gap-2 bg-white dark:bg-[#151518] px-3.5 py-1.5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
                    <span className="text-[16px] font-black text-zinc-900 dark:text-white">
                      {property.rating.toFixed(1)}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span className="text-[12px] text-zinc-400 font-medium">
                      ({property.reviewCount ?? 0} đánh giá)
                    </span>
                  </div>
                ) : null}
              </div>

              {/* Address Pin + loại + trạng thái */}
              <div className="flex flex-wrap items-center gap-2 text-zinc-500 dark:text-zinc-400 text-[13.5px]">
                <MapPin className="w-4 h-4 text-zinc-400 shrink-0" />
                <span>{property.address}</span>
                {fromBe && (
                  <>
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-0.5 text-[11.5px] font-semibold text-zinc-700 dark:text-zinc-200">
                      {property.listingType === "buy" ? "Cần bán" : "Cho thuê"} · {property.propertyTypeLabel}
                    </span>
                    {property.beStatus && BE_STATUS_BADGE[property.beStatus] && (
                      <span className="rounded-full bg-amber-100 dark:bg-amber-950/50 px-2.5 py-0.5 text-[11.5px] font-semibold text-amber-800 dark:text-amber-300">
                        {BE_STATUS_BADGE[property.beStatus]}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Description Paragraph */}
            <div className="bg-white dark:bg-[#151518] rounded-3xl p-6 sm:p-7 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
              <h2 className="text-[15.5px] font-bold text-zinc-900 dark:text-white mb-3">Mô tả bất động sản</h2>
              <p className="text-zinc-600 dark:text-zinc-300 text-[14px] leading-relaxed whitespace-pre-line">
                {property.description || <span className="italic text-zinc-400">Chủ trọ chưa viết mô tả.</span>}
              </p>
            </div>

            {/* Room Thumbnails (Click to view Lightbox) */}
            {property.roomImages && property.roomImages.length > 0 && (
              <div>
                <h3 className="text-[15px] font-bold text-zinc-900 dark:text-white mb-3">
                  Không gian thực tế các phòng
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {property.roomImages.map((room, ri, rooms) => (
                    <div
                      key={room.name}
                      onClick={() => openLightbox(rooms.map((r) => ({ url: r.url, title: r.name })), ri)}
                      className="group relative rounded-2xl overflow-hidden aspect-[4/3] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80 cursor-pointer shadow-xs hover:shadow-md transition-all"
                    >
                      <img
                        onError={imgFallback}
                        src={room.url}
                        alt={room.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end justify-between p-3">
                        <span className="text-[12px] font-bold text-white leading-tight">
                          {room.name}
                        </span>
                        <Eye className="w-3.5 h-3.5 text-white/80 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Amenities Grid */}
            <div className="bg-white dark:bg-[#151518] rounded-3xl p-6 sm:p-7 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-[15.5px] font-bold text-zinc-900 dark:text-white">
                  Tiện ích &amp; Đặc quyền
                </h2>
                {fromBe && (
                  <span className="text-[12px] text-zinc-400">
                    Có {property.amenityCodes?.length ?? 0} / {BE_AMENITIES.length} tiện ích
                  </span>
                )}
              </div>

              {/* Tin BE: đủ 11 tiện ích của BE — có thì đậm, không có thì mờ */}
              {fromBe ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {BE_AMENITIES.map((code) => {
                    const has = property.amenityCodes?.includes(code);
                    const Icon = BE_AMENITY_ICON[code];
                    return (
                      <div
                        key={code}
                        className={`flex items-center gap-3 p-3.5 rounded-2xl border text-[13px] font-semibold ${
                          has
                            ? "bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200/60 dark:border-zinc-700/60 text-zinc-800 dark:text-zinc-200"
                            : "bg-white dark:bg-transparent border-zinc-100 dark:border-zinc-800/60 text-zinc-400 dark:text-zinc-500 opacity-60"
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            has ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950" : "bg-zinc-100 dark:bg-zinc-800/60"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span>{AMENITY_LABEL[code]}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {property.amenities.map((amenity) => {
                  const Icon = getAmenityIcon(amenity);
                  return (
                    <div
                      key={amenity}
                      className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-700/60 text-[13px] font-semibold text-zinc-800 dark:text-zinc-200"
                    >
                      <div className="w-8 h-8 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span>{amenity}</span>
                    </div>
                  );
                })}
              </div>
              )}
            </div>

            {/* Interactive Map View */}
            <div className="bg-white dark:bg-[#151518] rounded-3xl overflow-hidden border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
              <div className="p-5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4.5 h-4.5 text-zinc-900 dark:text-white" />
                  <h2 className="text-[15.5px] font-bold text-zinc-900 dark:text-white">
                    Vị trí thực tế trên bản đồ
                  </h2>
                </div>
                <span className="text-[12px] text-zinc-400">{property.city}</span>
              </div>

              <div className="h-[320px] w-full">
                <MapContainer
                  center={[property.lat, property.lng]}
                  zoom={15}
                  scrollWheelZoom={false}
                  className="w-full h-full"
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  />
                  <Marker position={[property.lat, property.lng]}>
                    <Popup>
                      <div className="text-center font-sans">
                        <p className="font-bold text-[13px] text-zinc-900">{property.title}</p>
                        <p className="text-[11px] text-zinc-500 mt-0.5">{property.address}</p>
                        <p className="font-extrabold text-[13px] text-zinc-900 mt-1">{property.priceDisplay}</p>
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            </div>

            {/* Mortgage Loan Calculator — chỉ có ý nghĩa với tin bán */}
            {property.listingType === "buy" && (
            <div className="bg-white dark:bg-[#151518] rounded-3xl p-6 sm:p-7 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
              <div className="flex items-center gap-2 mb-5">
                <Calculator className="w-5 h-5 text-zinc-900 dark:text-white" />
                <h2 className="text-[15.5px] font-extrabold text-zinc-900 dark:text-white">
                  Bảng dự toán tài chính &amp; Vay mua nhà
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-[12.5px] font-semibold mb-1">
                      <span className="text-zinc-500">Tỷ lệ vay:</span>
                      <span className="font-bold text-zinc-900 dark:text-white">{loanPercent}% ({loanLabel})</span>
                    </div>
                    <input
                      type="range"
                      min="30"
                      max="80"
                      step="5"
                      value={loanPercent}
                      onChange={(e) => setLoanPercent(Number(e.target.value))}
                      className="w-full accent-zinc-900 dark:accent-white cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[12.5px] font-semibold mb-1">
                      <span className="text-zinc-500">Thời hạn vay:</span>
                      <span className="font-bold text-zinc-900 dark:text-white">{loanYears} năm</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="25"
                      step="1"
                      value={loanYears}
                      onChange={(e) => setLoanYears(Number(e.target.value))}
                      className="w-full accent-zinc-900 dark:accent-white cursor-pointer"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Ước tính trả góp hàng tháng
                  </p>
                  <p className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
                    ~{monthly.value} <span className="text-xs font-normal">{monthly.unit}/tháng</span>
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    *Giả định lãi suất 8.0%/năm
                  </p>
                </div>
              </div>
            </div>
            )}
          </div>

          {/* ── Right Column: Brief Information Box ── */}
          <div className="w-full lg:w-[360px] shrink-0 sticky top-[138px]">
            <div className="bg-white dark:bg-[#151518] rounded-3xl p-6 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xl flex flex-col gap-5">

              {/* Brief Information Header */}
              <div>
                <p className="text-[11px] font-extrabold text-zinc-400 uppercase tracking-widest mb-2">
                  Brief Information
                </p>
                {property.agentName ? (
                  <div className="flex items-center gap-3">
                    <img
                      onError={imgFallback}
                      src={property.agentAvatar}
                      alt={property.agentName}
                      className="w-12 h-12 rounded-2xl object-cover border border-zinc-200 dark:border-zinc-700"
                    />
                    <div>
                      <p className="text-[14.5px] font-extrabold text-zinc-900 dark:text-white leading-tight">
                        {property.agentName}
                      </p>
                      <p className="text-[12px] text-zinc-400">{property.agentTitle}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center">
                        <UserRound className="w-5 h-5 text-zinc-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14.5px] font-extrabold text-zinc-900 dark:text-white leading-tight">Chủ trọ</p>
                        <p className="text-[11.5px] text-zinc-400 font-mono truncate">ID {property.ownerId?.slice(0, 8)}…</p>
                      </div>
                    </div>
                    <BeMissing
                      variant="block"
                      label="Tên, ảnh, SĐT chủ trọ"
                      detail="Tin có ownerId nhưng identity không có API công khai để tra người dùng theo id (chỉ /auth/me, /admin/users cho admin). Cần BE trả owner { fullName, phone } trong GET /listings/:id, hoặc thêm GET /users/:id công khai."
                    />
                  </div>
                )}
              </div>

              {/* Thông số: phòng ngủ, phòng tắm, diện tích */}
              <div className="grid grid-cols-3 gap-2 bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-2xl border border-zinc-200/60 dark:border-zinc-700/60 text-center">
                <div className="flex flex-col items-center gap-1">
                  <Bed className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
                  <span title="Phòng ngủ" className="text-[12.5px] font-extrabold text-zinc-900 dark:text-white">
                    {property.bedrooms ?? "—"}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Bath className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
                  <span title="Phòng tắm" className="text-[12.5px] font-extrabold text-zinc-900 dark:text-white">
                    {property.bathrooms ?? "—"}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Maximize2 className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
                  <span className="text-[12.5px] font-extrabold text-zinc-900 dark:text-white">
                    {property.area} m²
                  </span>
                </div>
              </div>

              {/* Giá: căn giữa, số đầy đủ đúng BE trả; hàng dưới chia 2 ô (đơn giá + cọc/pháp lý) để không bị trống */}
              <div className="rounded-2xl border border-zinc-200/70 dark:border-zinc-700/60 bg-zinc-50 dark:bg-zinc-800/40 overflow-hidden">
                <div className="px-4 pt-4 pb-3.5 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    {property.listingType === "buy" ? "Giá niêm yết" : "Giá thuê"}
                  </p>
                  <p className="mt-1 text-[24px] leading-tight font-extrabold text-zinc-900 dark:text-white tabular-nums">
                    {property.priceExact ?? property.priceDisplay}
                  </p>
                  {property.priceVnd != null && (
                    <p className="mt-0.5 text-[12px] text-zinc-500 dark:text-zinc-400">
                      ≈ {formatVndShort(property.priceVnd)}
                    </p>
                  )}
                </div>
                {(() => {
                  const cells: { label: string; value: string }[] = [];
                  const perM2 = pricePerM2Label(property);
                  if (perM2) cells.push({ label: "Đơn giá", value: perM2 });
                  if (property.listingType === "buy") {
                    if (property.legalStatus) cells.push({ label: "Pháp lý", value: property.legalStatus });
                  } else {
                    cells.push({
                      label: fromBe ? "Đặt cọc (10%)" : "Đặt cọc",
                      value: fromBe
                        ? property.depositAmountVnd
                          ? `${property.depositAmountVnd.toLocaleString("vi-VN")} đ`
                          : "—"
                        : "2 tháng tiền thuê",
                    });
                  }
                  if (cells.length === 0) return null;
                  return (
                    <div
                      className={`grid border-t border-zinc-200/70 dark:border-zinc-700/60 divide-x divide-zinc-200/70 dark:divide-zinc-700/60 ${
                        cells.length === 2 ? "grid-cols-2" : "grid-cols-1"
                      }`}
                    >
                      {cells.map((c) => (
                        <div key={c.label} className="px-3 py-2.5 text-center">
                          <p className="text-[11px] text-zinc-400">{c.label}</p>
                          <p className="mt-0.5 text-[13.5px] font-bold text-zinc-900 dark:text-white tabular-nums">{c.value}</p>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2.5">
                {/* Đặt cọc giữ chỗ (tin cho thuê) — hành động chính */}
                <DepositButton property={property} variant="detail" />
                {canDeposit(property) && (
                  <p className="-mt-1 flex items-center justify-center gap-1.5 text-[11.5px] text-zinc-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    Giữ chỗ 10 phút · Tiền qua ví trung gian · Hoàn 70% trong 48 giờ
                  </p>
                )}

                <Button
                  onClick={() => setShowPhone((v) => !v)}
                  disabled={!property.agentPhone}
                  size="lg"
                  variant={canDeposit(property) ? "outline" : "default"}
                  className={
                    canDeposit(property)
                      ? "rounded-2xl border-zinc-200 dark:border-zinc-700 font-bold text-[13.5px] py-5"
                      : "rounded-2xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 font-extrabold text-[14px] py-6 shadow-md"
                  }
                >
                  <Phone className="w-4 h-4 mr-2" />
                  {showPhone ? property.agentPhone : "Show contacts / Hiện SĐT"}
                </Button>
                {fromBe && !property.agentPhone && (
                  <BeMissing className="-mt-1 self-center" label="SĐT chủ trọ" detail="cần owner.phone trong chi tiết tin" />
                )}

                <div className="flex gap-2">
                  <Button
                    onClick={() => requireAuth(startChat, { reason: "chat" })}
                    disabled={openChat.isPending}
                    variant="outline"
                    size="lg"
                    className="flex-1 rounded-2xl border-zinc-200 dark:border-zinc-700 font-bold text-[13px] py-5 gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Chat trực tiếp
                  </Button>

                  {/* Chỉ tin còn trống mới đặt lịch xem: đang giữ chỗ / đã cọc / đã cho thuê / đang ẩn thì ẩn nút */}
                  {property.status === "active" ? (
                    <Button
                      onClick={() =>
                        requireAuth(
                          () => (fromBe ? createViewing.mutate(property.id) : setScheduleSent(true)),
                          { reason: "viewing" },
                        )
                      }
                      disabled={createViewing.isPending || scheduleSent}
                      variant="outline"
                      size="lg"
                      className="flex-1 rounded-2xl border-zinc-200 dark:border-zinc-700 font-bold text-[13px] py-5 gap-1.5"
                    >
                      {createViewing.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarDays className="w-4 h-4" />}
                      Đặt lịch xem
                    </Button>
                  ) : (
                    <span className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-zinc-200 px-3 py-2.5 text-center text-[12.5px] font-semibold text-zinc-400 dark:border-zinc-700">
                      <CalendarDays className="h-4 w-4 shrink-0" />
                      {property.status === "rented" ? "Đã cho thuê — không nhận lịch xem" : property.status === "sold" ? "Đã bán — không nhận lịch xem" : "Đã có người đặt cọc — tạm ngừng nhận lịch xem"}
                    </span>
                  )}
                </div>
                {fromBe && (
                  <BeMissing
                    className="-mt-1 self-start"
                    label="Chat trực tiếp"
                    detail="service notification / chat (/conversations, /ws) chưa được viết"
                  />
                )}

                {chatNote && (
                  <p className="text-[12px] text-amber-600 dark:text-amber-400 text-center">{chatNote}</p>
                )}

                {scheduleSent && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[12.5px] font-semibold text-center flex items-center justify-center gap-1.5">
                    <Check className="w-4 h-4" />
                    Đã gửi yêu cầu hẹn lịch xem nhà thành công!
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════
            SIMILAR PROPERTIES SECTION
        ══════════════════════════════════════════════════════════ */}
        {similarProperties.length > 0 && (
          <div className="mt-16 pt-10 border-t border-zinc-200/80 dark:border-zinc-800/80">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[11px] font-extrabold text-zinc-400 uppercase tracking-widest mb-1">
                  Đề xuất phù hợp
                </p>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-white">
                  Bất động sản tương tự dành cho bạn
                </h2>
              </div>
              <Link href={lastListUrl ?? "/properties"}>
                <Button variant="outline" className="rounded-full text-[13px] font-bold">
                  Xem tất cả
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {similarProperties.map((sim) => (
                <Link
                  key={sim.id}
                  href={`/properties/${sim.id}`}
                  className="group flex flex-col bg-white dark:bg-[#151518] rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs hover:shadow-xl transition-all"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-zinc-100 dark:bg-zinc-800">
                    <img
                      onError={imgFallback}
                      src={sim.thumbnailUrl}
                      alt={sim.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 bg-zinc-900/80 text-white px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase backdrop-blur-md">
                      {sim.listingType === "buy" ? "Cần bán" : "Cho thuê"}
                    </div>
                  </div>
                  <div className="p-4 flex flex-col gap-2">
                    <p className="text-[18px] font-black text-zinc-900 dark:text-white">
                      {sim.priceDisplay}
                    </p>
                    <h3 className="text-[14.5px] font-bold text-zinc-800 dark:text-zinc-200 line-clamp-1">
                      {sim.title}
                    </h3>
                    <p className="text-[12px] text-zinc-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{sim.district}, {sim.city}</span>
                    </p>
                    <div className="flex items-center gap-3 pt-2 mt-1 border-t border-zinc-100 dark:border-zinc-800 text-[12px] text-zinc-500">
                      {sim.bedrooms != null && <span className="flex items-center gap-1"><Bed className="w-3.5 h-3.5" /> {sim.bedrooms} PN</span>}
                      {sim.bathrooms != null && <span className="flex items-center gap-1"><Bath className="w-3.5 h-3.5" /> {sim.bathrooms} PT</span>}
                      <span className="flex items-center gap-1 ml-auto"><Maximize2 className="w-3.5 h-3.5" /> {sim.area} m²</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════
          IMAGE LIGHTBOX MODAL
      ══════════════════════════════════════════════════════════ */}
      {lightbox && (() => {
        const current = lightbox.images[lightbox.index];
        const total = lightbox.images.length;
        const multi = total > 1;
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Xem ảnh"
            onClick={closeLightbox}
            className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-zinc-950/95 backdrop-blur-xl text-white animate-in fade-in duration-200"
          >
            {/* Thanh trên: bộ đếm · tiêu đề · đóng */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-between gap-4 px-4 sm:px-8 py-4"
            >
              <span className="min-w-16 text-[13px] font-semibold text-white/70 tabular-nums">
                {multi ? `${lightbox.index + 1} / ${total}` : ""}
              </span>
              <p className="flex-1 truncate text-center text-[14px] font-semibold text-white/90">{current.title}</p>
              <div className="min-w-16 flex justify-end">
                <button
                  onClick={closeLightbox}
                  aria-label="Đóng"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Ảnh chính + nút chuyển hai bên (nằm trong lưới nên không bao giờ bị tràn khỏi màn hình) */}
            <div className="flex-1 min-h-0 w-full grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 sm:gap-6 px-3 sm:px-8">
              {multi ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    stepLightbox(-1);
                  }}
                  aria-label="Ảnh trước"
                  className="w-12 h-12 rounded-full bg-white/10 hover:bg-white hover:text-zinc-900 border border-white/15 flex items-center justify-center transition-all"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              ) : (
                <span />
              )}
              <div className="h-full min-h-0 min-w-0 flex items-center justify-center">
                <img
                  key={current.url}
                  onClick={(e) => e.stopPropagation()}
                  onError={imgFallback}
                  src={current.url}
                  alt={current.title}
                  className="max-w-full max-h-full object-contain rounded-xl shadow-2xl animate-in fade-in zoom-in-95 duration-300"
                />
              </div>
              {multi ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    stepLightbox(1);
                  }}
                  aria-label="Ảnh sau"
                  className="w-12 h-12 rounded-full bg-white/10 hover:bg-white hover:text-zinc-900 border border-white/15 flex items-center justify-center transition-all"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              ) : (
                <span />
              )}
            </div>

            {/* Dải ảnh nhỏ — có khoảng đệm để viền ảnh đang chọn không bị cắt */}
            {multi ? (
              <div onClick={(e) => e.stopPropagation()} className="w-full px-4 pt-4 pb-3">
                <div className="mx-auto flex w-fit max-w-full gap-2.5 overflow-x-auto p-1.5">
                  {lightbox.images.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setLightbox({ ...lightbox, index: i })}
                      aria-label={`Ảnh ${i + 1}`}
                      className={`shrink-0 w-20 h-14 sm:w-24 sm:h-16 rounded-xl overflow-hidden border-2 transition-all ${
                        i === lightbox.index
                          ? "border-white opacity-100 scale-105"
                          : "border-transparent opacity-45 hover:opacity-85"
                      }`}
                    >
                      <img onError={imgFallback} src={img.url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-center text-[11.5px] text-white/40">Dùng phím ← → để chuyển ảnh · Esc để đóng</p>
              </div>
            ) : (
              <div className="h-6" />
            )}
          </div>
        );
      })()}
    </div>
  );
};
