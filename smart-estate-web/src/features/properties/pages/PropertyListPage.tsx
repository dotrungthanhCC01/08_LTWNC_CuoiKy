"use client";

import { memo, useState, useMemo, useRef, useEffect } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { useCompareStore } from "@/features/properties/store/compare.store";
import { rememberListUrl } from "@/features/properties/lib/listReturn";
import Link from "next/link";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import {
  Search,
  MapPin,
  Bed,
  Bath,
  Maximize2,
  Heart,
  Star,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  RotateCcw,
  GitCompare,
  X,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { type Property } from "@/features/properties/model";
import { BE_STATUS_BADGE, imgFallback, typeTagCls, useSearchProperties } from "@/features/properties/api/properties.api";
import { AMENITY_LABEL, useCities, useDistricts } from "@/features/listings/api/listings.api";
import { PROPERTY_TYPES_OPTIONS } from "@/features/properties/model";
import {
  EMPTY_FILTERS,
  countActiveFilters,
  filtersFromSearchParams,
  filtersToSearchParams,
  toBeParams,
  type SortKey,
} from "@/features/properties/lib/filters";
import { getErrorMessage } from "@/lib/axios";
import { CustomSelect } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/features/favorites/context/FavoritesContext";
import { DepositButton } from "@/features/deposits/components/DepositButton";
import { SaleCardFooter } from "@/features/properties/components/SaleCardFooter";
import { PropertySearchHeader } from "@/features/properties/components/PropertySearchHeader";
import {
  PropertyFilterModal,
  type PropertyFilterValues,
} from "@/features/properties/components/PropertyFilterModal";
import { PropertyMap } from "@/features/properties/components/PropertyMap";
import { CompareBar } from "@/features/properties/components/CompareBar";

/** Nhãn loại BĐS: tin BE dùng nhãn của BE (Phòng trọ / Căn hộ / Nhà nguyên căn) */
const typeLabel = (p: Property) =>
  p.propertyTypeLabel ??
  (p.propertyType === "apartment" ? "Căn hộ" : p.propertyType === "villa" ? "Biệt thự" : p.propertyType === "student_room" ? "Phòng trọ" : "Nhà nguyên căn");

// ─── Property Grid Card — đồng bộ LuxuryPropertyCard ───────────────────────────
const PropertyGridCard = memo(function PropertyGridCard({
  property,
  isHovered,
  onHover,
  isComparing,
  onToggleCompare,
}: {
  property: Property;
  isHovered?: boolean;
  onHover?: (id: string | null) => void;
  isComparing?: boolean;
  onToggleCompare?: (id: string) => void;
}) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const liked = isFavorite(property.id);

  return (
    <Link
      href={`/properties/${property.id}`}
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group flex flex-col bg-white dark:bg-[#151518] rounded-2xl overflow-hidden border transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
        isHovered
          ? "border-zinc-300 dark:border-zinc-600 shadow-md"
          : "border-zinc-200/80 dark:border-zinc-800/80 shadow-xs"
      }`}
    >
      {/* Image Banner */}
      <div className="relative aspect-16/10 overflow-hidden bg-zinc-100 dark:bg-zinc-800">
        <img
          onError={imgFallback}
          src={property.thumbnailUrl}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />

        {/* Badges */}
        <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 z-10">
          <span className="px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase bg-zinc-900/85 text-white backdrop-blur-md">
            {property.listingType === "buy" ? "Cần bán" : "Cho thuê"}
          </span>
          {property.isNew && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/90 dark:bg-zinc-900/90 text-zinc-900 dark:text-white backdrop-blur-md">
              Mới
            </span>
          )}
          {property.beStatus && BE_STATUS_BADGE[property.beStatus] && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-400/95 text-amber-950 backdrop-blur-md">
              {BE_STATUS_BADGE[property.beStatus]}
            </span>
          )}
        </div>

        {/* Top Right: Compare + Favorite */}
        <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 z-10">
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleCompare?.(property.id);
            }}
            title={isComparing ? "Bỏ so sánh" : "Thêm so sánh"}
            className={`w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center shadow-md hover:scale-110 active:scale-95 transition-all ${
              isComparing
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950"
                : "bg-white/90 dark:bg-zinc-900/90 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
            }`}
          >
            {isComparing ? <X className="w-4 h-4" /> : <GitCompare className="w-4 h-4" />}
          </button>

          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleFavorite(property.id);
            }}
            className="w-9 h-9 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md flex items-center justify-center shadow-md hover:scale-110 active:scale-95 transition-all"
          >
            <Heart
              className={`w-4.5 h-4.5 transition-colors ${
                liked ? "fill-rose-500 text-rose-500" : "text-zinc-500 dark:text-zinc-400"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Content Area — đồng bộ LuxuryPropertyCard */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        {/* Specs bar */}
        <div className="flex items-center gap-4 text-zinc-500 dark:text-zinc-400 text-[12.5px] font-medium border-b border-zinc-100 dark:border-zinc-800/80 pb-3">
          {property.bedrooms != null && property.bedrooms > 0 && (
            <span className="flex items-center gap-1.5">
              <Bed className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
              Bed - {String(property.bedrooms).padStart(2, "0")}
            </span>
          )}
          {property.bathrooms != null && property.bathrooms > 0 && (
            <span className="flex items-center gap-1.5">
              <Bath className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
              Bath - {String(property.bathrooms).padStart(2, "0")}
            </span>
          )}
          {property.fromBe && property.bedrooms == null && property.bathrooms == null && (
            <span className="text-[11.5px] text-zinc-400 italic">Chủ trọ chưa khai số phòng</span>
          )}
          <span className="flex items-center gap-1.5 ml-auto">
            <Maximize2 className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
            {property.area} m²
          </span>
        </div>

        {/* Title + Location */}
        <div>
          <h3 className="text-[16px] font-bold text-zinc-900 dark:text-white line-clamp-1 group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition-colors">
            {property.title}
          </h3>
          <div className="flex items-center gap-1 text-zinc-400 text-[12.5px] mt-1">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{property.district}, {property.city}</span>
          </div>
        </div>

        {/* Price & loại BĐS */}
        <div className="flex items-center justify-between gap-2 pt-1 mt-auto">
          <span className="text-[20px] font-black text-zinc-900 dark:text-white whitespace-nowrap">
            {property.priceDisplay}
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className={typeTagCls}>{typeLabel(property)}</span>
            {property.rating != null && (
              <div className="flex items-center gap-1 bg-zinc-50 dark:bg-zinc-800/60 px-2 py-1 rounded-md border border-zinc-100 dark:border-zinc-800">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span className="text-[12px] font-bold text-zinc-800 dark:text-zinc-200">
                  {property.rating.toFixed(1)}
                </span>
              </div>
            )}
          </div>
        </div>

        <DepositButton property={property} />
        <SaleCardFooter property={property} />
      </div>
    </Link>
  );
});

// ─── Property List Card (Compact) ────────────────────────────────────────────
const PropertyListCard = memo(function PropertyListCard({
  property,
  isHovered,
  onHover,
  isComparing,
  onToggleCompare,
}: {
  property: Property;
  isHovered?: boolean;
  onHover?: (id: string | null) => void;
  isComparing?: boolean;
  onToggleCompare?: (id: string) => void;
}) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const liked = isFavorite(property.id);

  return (
    <Link
      href={`/properties/${property.id}`}
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group flex flex-col sm:flex-row bg-white dark:bg-[#151518] rounded-2xl overflow-hidden border transition-all duration-300 hover:shadow-xl ${
        isHovered
          ? "border-zinc-300 dark:border-zinc-600 shadow-md"
          : "border-zinc-200/80 dark:border-zinc-800/80 shadow-xs"
      }`}
    >
      {/* Thumbnail */}
      <div className="relative sm:w-56 aspect-16/10 sm:aspect-auto overflow-hidden bg-zinc-100 dark:bg-zinc-800 shrink-0">
        <img
          onError={imgFallback}
          src={property.thumbnailUrl}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase bg-zinc-900/85 text-white backdrop-blur-md">
            {property.listingType === "buy" ? "Cần bán" : "Cho thuê"}
          </span>
          {property.beStatus && BE_STATUS_BADGE[property.beStatus] && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/95 text-amber-950">
              {BE_STATUS_BADGE[property.beStatus]}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col justify-between flex-1 gap-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 text-[18px] sm:text-[20px] font-black text-zinc-900 dark:text-white whitespace-nowrap">
              {property.priceDisplay}
              <span className={typeTagCls}>{typeLabel(property)}</span>
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggleCompare?.(property.id);
                }}
                title={isComparing ? "Bỏ so sánh" : "Thêm so sánh"}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  isComparing
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                {isComparing ? <X className="w-3.5 h-3.5" /> : <GitCompare className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleFavorite(property.id);
                }}
                className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-rose-500 transition-colors"
              >
                <Heart className={`w-3.5 h-3.5 ${liked ? "fill-rose-500 text-rose-500" : ""}`} />
              </button>
            </div>
          </div>

          <h3 className="text-[15px] font-bold text-zinc-900 dark:text-white line-clamp-1 mt-1 group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition-colors">
            {property.title}
          </h3>

          <p className="text-[12.5px] text-zinc-400 flex items-center gap-1 mt-1">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{property.district}, {property.city}</span>
          </p>

          <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400 line-clamp-2 mt-2 leading-relaxed">
            {property.description}
          </p>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800 text-[12.5px] text-zinc-500">
          <div className="flex items-center gap-3">
            {property.bedrooms != null && (
              <>
                <span className="flex items-center gap-1">
                  <Bed className="w-3.5 h-3.5" />
                  {property.bedrooms} PN
                </span>
                <span>•</span>
              </>
            )}
            {property.bathrooms != null && (
              <>
                <span className="flex items-center gap-1">
                  <Bath className="w-3.5 h-3.5" />
                  {property.bathrooms} WC
                </span>
                <span>•</span>
              </>
            )}
            <span className="flex items-center gap-1">
              <Maximize2 className="w-3.5 h-3.5" />
              {property.area} m²
            </span>
          </div>
          {property.rating != null && (
            <div className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="font-bold text-zinc-700 dark:text-zinc-200">{property.rating.toFixed(1)}</span>
            </div>
          )}
        </div>

        <DepositButton property={property} className="mt-3 sm:w-auto sm:px-5 sm:self-end" />
      </div>
    </Link>
  );
});

// ─── Main PropertyListPage ──────────────────────────────────────────────────────
export const PropertyListPage = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const setSearchParams = (params: URLSearchParams) => {
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [hoveredPropertyId, setHoveredPropertyId] = useState<string | null>(null);
  // So sánh BĐS: state toàn cục (Zustand), chọn ở thẻ BĐS, hiển thị ở CompareBar
  const compareIds = useCompareStore((s) => s.ids);
  const handleToggleCompare = useCompareStore((s) => s.toggle);
  const removeCompare = useCompareStore((s) => s.remove);
  const clearCompare = useCompareStore((s) => s.clear);
  // Rời trang danh sách thì bỏ lựa chọn (giữ hành vi như khi còn là state cục bộ)
  useEffect(() => clearCompare, [clearCompare]);
  // Số trang nằm trong URL (?page=2) → bấm vào tin rồi quay lại vẫn đúng trang đang xem
  const currentPage = Math.max(1, Number(searchParams.get("page")) || 1);
  const itemsPerPage = 6;
  const cardsScrollRef = useRef<HTMLDivElement>(null);
  // < lg: hàng thẻ vuốt ngang dưới bản đồ
  const carouselRef = useRef<HTMLDivElement>(null);

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (page > 1) params.set("page", String(page));
    else params.delete("page");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    cardsScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    // < lg: thẻ nằm trên một hàng vuốt ngang → về thẻ đầu
    carouselRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  };

  // Ghi nhớ URL danh sách hiện tại cho nút quay lại ở trang chi tiết
  const listUrl = `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
  useEffect(() => {
    rememberListUrl(listUrl);
  }, [listUrl]);

  const [filters, setFilters] = useState<PropertyFilterValues>(() => filtersFromSearchParams(searchParams));

  // Đồng bộ filters khi URL thay đổi (back/forward, link từ trang khác).
  // Cập nhật state ngay trong lúc render thay vì dùng useEffect để tránh render 2 lần.
  const [prevSearchParams, setPrevSearchParams] = useState(searchParams);
  if (searchParams !== prevSearchParams) {
    setPrevSearchParams(searchParams);
    setFilters(filtersFromSearchParams(searchParams));
  }

  // Dữ liệu thật: GET /listings với tham số bộ lọc (tỉnh, quận, thuê/bán, giá, diện tích, số phòng, tiện ích, còn trống)
  const listingsQuery = useSearchProperties(toBeParams(filters, sortBy));
  const source = useMemo(() => listingsQuery.data ?? [], [listingsQuery.data]);

  // Tên tỉnh / quận cho thanh "Đang lọc" và bản đồ
  const cities = useCities();
  const districts = useDistricts(filters.cityId || undefined);
  const cityName = cities.data?.find((c) => c.id === filters.cityId)?.name ?? "";
  const districtName = districts.data?.find((d) => d.id === filters.districtId)?.name ?? "";

  const compareProperties = useMemo(() => source.filter((p) => compareIds.includes(p.id)), [compareIds, source]);

  const applyFilters = (newFilters: PropertyFilterValues) => {
    setFilters(newFilters);
    setSearchParams(filtersToSearchParams(newFilters));
  };

  const resetFilters = () => applyFilters(EMPTY_FILTERS);

  // Ô từ khoá hiện chữ ngay, nhưng chỉ lọc lại danh sách khi ngừng gõ 300ms
  const keyword = useDebounce(filters.keyword, 300);

  // Phần BE chưa lọc được: loại BĐS (propertyType), từ khoá (q), sắp xếp theo diện tích
  const filteredProperties = useMemo(() => {
    let list = [...source];
    if (filters.propertyType)
      list = list.filter((p) =>
        filters.propertyType === "family"
          ? ["apartment", "house", "villa"].includes(p.propertyType)
          : p.propertyType === filters.propertyType,
      );
    if (keyword.trim()) {
      const kw = keyword.trim().toLowerCase();
      list = list.filter((p) =>
        [p.title, p.address, p.description, p.district, p.city].some((s) => s?.toLowerCase().includes(kw)),
      );
    }
    if (sortBy === "area") list.sort((a, b) => b.area - a.area);
    return list;
  }, [filters.propertyType, keyword, sortBy, source]);

  const totalPages = Math.ceil(filteredProperties.length / itemsPerPage) || 1;
  const paginatedProperties = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredProperties.slice(start, start + itemsPerPage);
  }, [filteredProperties, currentPage]);

  // < lg: bản đồ ở trên, thẻ vuốt ngang ở dưới. Vuốt tới thẻ nào thì sáng ghim của thẻ đó trên bản đồ…
  const onCarouselScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (viewMode !== "grid" || window.matchMedia("(min-width: 1024px)").matches) return;
    const el = e.currentTarget;
    const first = el.firstElementChild as HTMLElement | null;
    if (!first) return;
    const step = first.offsetWidth + 14; // 14px = gap-3.5
    const p = paginatedProperties[Math.round(el.scrollLeft / step)];
    if (p && p.id !== hoveredPropertyId) setHoveredPropertyId(p.id);
  };
  // …và bấm ghim trên bản đồ thì cuộn hàng thẻ tới đúng tin đó
  const selectFromMap = (id: string | null) => {
    setHoveredPropertyId(id);
    const i = id ? paginatedProperties.findIndex((p) => p.id === id) : -1;
    const card = i >= 0 ? (carouselRef.current?.children[i] as HTMLElement | undefined) : undefined;
    card?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  const activeTagsSummary = useMemo(() => {
    const list: string[] = [];
    if (cityName) list.push(cityName);
    if (districtName) list.push(districtName);
    if (filters.listingType) list.push(filters.listingType === "buy" ? "Cần bán" : "Cho thuê");
    if (filters.propertyType)
      list.push(PROPERTY_TYPES_OPTIONS.find((o) => o.value === filters.propertyType)?.label ?? "Căn hộ & Nhà");
    if (filters.minBedrooms) list.push(`≥ ${filters.minBedrooms} PN`);
    if (filters.minBathrooms) list.push(`≥ ${filters.minBathrooms} WC`);
    if (filters.minArea || filters.maxArea) list.push(`${filters.minArea || 0}–${filters.maxArea || "∞"} m²`);
    if (filters.priceRange) list.push("Khoảng giá");
    if (filters.available) list.push("Còn trống");
    filters.amenities.forEach((a) => list.push(AMENITY_LABEL[a]));
    return list;
  }, [filters, cityName, districtName]);

  const activeFilterCount = countActiveFilters(filters);

  const sortOptions = [
    { value: "newest", label: "Mới nhất" },
    { value: "price-asc", label: "Giá: Thấp đến cao" },
    { value: "price-desc", label: "Giá: Cao đến thấp" },
    { value: "area", label: "Diện tích lớn nhất" },
  ];

  return (
    // lg+: cao đúng một màn hình, chỉ vùng thẻ cuộn (bản đồ ghim bên phải). < lg: bản đồ trên, hàng thẻ vuốt ngang dưới.
    <div className="w-full flex flex-col lg:h-[calc(100dvh-32px)]">
      {/* ── Sticky Search Header ── */}
      <PropertySearchHeader
        keyword={filters.keyword}
        onKeywordChange={(val) => applyFilters({ ...filters, keyword: val })}
        activeFilterCount={activeFilterCount}
        onOpenFilterModal={() => setIsFilterModalOpen(true)}
      />

      {/* ── Split-screen body: left column is 3-zone, right map is pinned ── */}
      <div className="flex-1 flex gap-4 min-h-0">

        {/* ── Left Column: toolbar (fixed) | cards (scroll) | pagination (fixed) ── */}
        <div className="flex-1 min-w-0 flex flex-col">

          {/* ① Toolbar — always visible, never scrolls */}
          <div className="shrink-0 bg-white dark:bg-[#151518] p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h1 className="text-[16px] font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                  <span>Danh sách bất động sản</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white">
                    {filteredProperties.length} kết quả
                  </span>
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/60 dark:border-zinc-700/60">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-1.5 rounded-lg transition-all ${
                      viewMode === "grid" ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs" : "text-zinc-400"
                    }`}
                    title="Chế độ lưới"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-1.5 rounded-lg transition-all ${
                      viewMode === "list" ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs" : "text-zinc-400"
                    }`}
                    title="Chế độ danh sách"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
                <CustomSelect options={sortOptions} value={sortBy} onChange={(v) => setSortBy(v as SortKey)} className="w-44 text-[12px]" />
              </div>
            </div>


            {activeTagsSummary.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest mr-1">Đang lọc:</span>
                {activeTagsSummary.map((tag, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200/80 dark:border-zinc-700/80">
                    {tag}
                  </span>
                ))}
                <button onClick={resetFilters} className="flex items-center gap-1 text-[11.5px] font-bold text-rose-500 hover:text-rose-600 ml-auto transition-colors">
                  <RotateCcw className="w-3 h-3" />
                  Xóa lọc
                </button>
              </div>
            )}
          </div>

          {/* Bản đồ cho < lg: luôn hiện phía trên hàng thẻ (lg+ dùng bản đồ ghim ở cột phải) */}
          <div className="lg:hidden mt-3 h-[42dvh] min-h-64">
            <PropertyMap
              properties={filteredProperties}
              selectedCity={cityName}
              selectedDistrict={districtName}
              hoveredPropertyId={hoveredPropertyId}
              onSelectProperty={selectFromMap}
            />
          </div>

          {/* ② Cards area — lg+: chỉ vùng này cuộn dọc */}
          <div
            ref={cardsScrollRef}
            className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: "none" } as React.CSSProperties}
          >
            {listingsQuery.isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 py-16 text-[13px] text-zinc-400">
                <Loader2 className="h-6 w-6 animate-spin" />
                Đang tải tin đăng từ máy chủ…
              </div>
            ) : listingsQuery.isError ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 py-16 text-center">
                <AlertCircle className="h-7 w-7 text-rose-500" />
                <p className="text-[13.5px] text-zinc-600 dark:text-zinc-300">{getErrorMessage(listingsQuery.error)}</p>
                <Button onClick={() => listingsQuery.refetch()} className="rounded-full px-6 font-bold">Thử lại</Button>
              </div>
            ) : filteredProperties.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-[#151518] rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 text-center p-8 shadow-xs h-full">
                <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-3">
                  <Search className="w-7 h-7 text-zinc-400" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-1">Không tìm thấy bất động sản phù hợp</h3>
                <p className="text-zinc-400 text-[13.5px] max-w-sm mb-5">Vui lòng chọn lại khu vực hoặc thử mở rộng các điều kiện lọc.</p>
                <Button onClick={resetFilters} className="rounded-full px-6 font-bold">Xóa tất cả điều kiện lọc</Button>
              </div>
            ) : (
              <div
                ref={carouselRef}
                onScroll={onCarouselScroll}
                className={`grid gap-3.5 p-2.5 pt-6 pb-6 max-lg:pt-4 max-lg:pb-3 [&::-webkit-scrollbar]:hidden ${viewMode === "grid" ? "grid-cols-1 sm:grid-cols-2 max-lg:flex max-lg:overflow-x-auto max-lg:snap-x max-lg:snap-mandatory" : "grid-cols-1"}`}
              >
                {paginatedProperties.map((property) => (
                  // < lg, chế độ lưới: mỗi thẻ rộng 85% (điện thoại) / 46% (máy tính bảng), hít vào giữa khi vuốt ngang.
                  // Chế độ danh sách: thẻ chiếm hết bề ngang, xếp dọc dưới bản đồ.
                  <div key={property.id} className={viewMode === "grid" ? "max-lg:shrink-0 max-lg:w-[85%] sm:max-lg:w-[46%] max-lg:snap-center" : undefined}>
                  {viewMode === "grid" ? (
                    <PropertyGridCard
                      property={property}
                      isHovered={hoveredPropertyId === property.id}
                      onHover={setHoveredPropertyId}
                      isComparing={compareIds.includes(property.id)}
                      onToggleCompare={handleToggleCompare}
                    />
                  ) : (
                    <PropertyListCard
                      property={property}
                      isHovered={hoveredPropertyId === property.id}
                      onHover={setHoveredPropertyId}
                      isComparing={compareIds.includes(property.id)}
                      onToggleCompare={handleToggleCompare}
                    />
                  )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ③ Pagination & CompareBar Container */}
          <div className="shrink-0 flex flex-col gap-2.5">
            {compareProperties.length > 0 && (
              <CompareBar
                selectedProperties={compareProperties}
                onRemove={removeCompare}
                onClear={clearCompare}
              />
            )}

            {filteredProperties.length > 0 && (
              <div className="flex items-center justify-between bg-white dark:bg-[#151518] p-3.5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs animate-in fade-in slide-in-from-bottom-4 duration-500">
                <span className="text-[12.5px] font-medium text-zinc-500">
                  Trang <span className="font-bold text-zinc-900 dark:text-white">{currentPage}</span> / {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => handlePageChange(Math.max(currentPage - 1, 1))}
                    className="w-8 h-8 rounded-xl border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-600 dark:text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    title="Trang trước"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {/* Điện thoại: chỉ giữ nút trước/sau, số trang đã hiện bên trái */}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                    <button
                      key={pg}
                      onClick={() => handlePageChange(pg)}
                      className={`hidden sm:block w-8 h-8 rounded-xl text-[12.5px] font-bold transition-all ${
                        currentPage === pg
                          ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-md scale-105"
                          : "border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      }`}
                    >
                      {pg}
                    </button>
                  ))}
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => handlePageChange(Math.min(currentPage + 1, totalPages))}
                    className="w-8 h-8 rounded-xl border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-600 dark:text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    title="Trang sau"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Map — pinned, slightly smaller */}
        <div className="hidden lg:flex w-[38%] xl:w-[40%] shrink-0 h-full">
          <PropertyMap
            properties={filteredProperties}
            selectedCity={cityName}
            selectedDistrict={districtName}
            hoveredPropertyId={hoveredPropertyId}
            onSelectProperty={(id) => setHoveredPropertyId(id)}
          />
        </div>

      </div>

      <PropertyFilterModal
        open={isFilterModalOpen}
        onOpenChange={setIsFilterModalOpen}
        filters={filters}
        onApplyFilters={applyFilters}
        onResetFilters={resetFilters}
        filteredCount={filteredProperties.length}
      />
    </div>
  );
};
