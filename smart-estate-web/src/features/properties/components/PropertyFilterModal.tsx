import { useState } from "react";
import { SlidersHorizontal, RotateCcw, Search, MapPin, Tag, X, Banknote, Ruler, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogContent,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/select";
import {
  PROPERTY_TYPES_OPTIONS,
  PRICE_RANGES_BUY,
  PRICE_RANGES_RENT,
} from "@/features/properties/data/mockProperties";
import { AMENITY_LABEL, BE_AMENITIES, useCities, useDistricts, type BeAmenity } from "@/features/listings/api/listings.api";
import { EMPTY_FILTERS, type PropertyFilterValues } from "@/features/properties/lib/filters";

export type { PropertyFilterValues } from "@/features/properties/lib/filters";

interface PropertyFilterModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: PropertyFilterValues;
  onApplyFilters: (filters: PropertyFilterValues) => void;
  onResetFilters: () => void;
  filteredCount: number;
}

const labelCls = "text-[10.5px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5";
const segBtn = (active: boolean) =>
  `flex-1 py-1.5 rounded-lg text-[12px] font-bold transition-all ${
    active ? "bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-xs" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
  }`;
const numInput =
  "w-full h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 px-3 text-[13px] outline-none focus:border-zinc-900 dark:focus:border-white";

/** Bộ lọc theo đúng tham số GET /listings của BE (+ loại BĐS, lọc ở FE) */
export const PropertyFilterModal = ({
  open,
  onOpenChange,
  filters: initialFilters,
  onApplyFilters,
  onResetFilters,
  filteredCount,
}: PropertyFilterModalProps) => {
  const [draft, setDraft] = useState<PropertyFilterValues>(initialFilters);
  const cities = useCities();
  // Toàn bộ quận BE trả về (đồng bộ với form đăng tin)
  const districts = useDistricts(draft.cityId || undefined);

  // Mở hộp thoại thì nạp lại bộ lọc đang áp dụng (cập nhật ngay khi render, không qua effect)
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setDraft(initialFilters);
  }

  const set = <K extends keyof PropertyFilterValues>(k: K, v: PropertyFilterValues[K]) =>
    setDraft((prev) => ({ ...prev, [k]: v }));

  const toggleAmenity = (code: BeAmenity) =>
    setDraft((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(code) ? prev.amenities.filter((a) => a !== code) : [...prev.amenities, code],
    }));

  const cityName = cities.data?.find((c) => c.id === draft.cityId)?.name;
  const districtName = districts.data?.find((d) => d.id === draft.districtId)?.name;
  const priceRanges = draft.listingType === "buy" ? PRICE_RANGES_BUY : PRICE_RANGES_RENT;

  // Tag các tiêu chí đang chọn (bấm × để bỏ)
  const activeTags: { label: string; clear: () => void }[] = [];
  if (cityName) activeTags.push({ label: cityName, clear: () => setDraft((p) => ({ ...p, cityId: "", districtId: "" })) });
  if (districtName) activeTags.push({ label: districtName, clear: () => set("districtId", "") });
  if (draft.listingType)
    activeTags.push({ label: draft.listingType === "buy" ? "Cần bán" : "Cho thuê", clear: () => set("listingType", "") });
  if (draft.propertyType) {
    const t = PROPERTY_TYPES_OPTIONS.find((o) => o.value === draft.propertyType);
    activeTags.push({ label: t?.label ?? "Căn hộ & Nhà", clear: () => set("propertyType", "") });
  }
  if (draft.priceRange) {
    const r = priceRanges.find((x) => `${x.min}-${x.max}` === draft.priceRange);
    activeTags.push({ label: r?.label ?? `Giá ${draft.priceRange}`, clear: () => set("priceRange", "") });
  }
  if (draft.minArea || draft.maxArea)
    activeTags.push({
      label: `${draft.minArea || 0}–${draft.maxArea || "∞"} m²`,
      clear: () => setDraft((p) => ({ ...p, minArea: "", maxArea: "" })),
    });
  if (draft.minBedrooms) activeTags.push({ label: `≥ ${draft.minBedrooms} PN`, clear: () => set("minBedrooms", "") });
  if (draft.minBathrooms) activeTags.push({ label: `≥ ${draft.minBathrooms} WC`, clear: () => set("minBathrooms", "") });
  if (draft.available) activeTags.push({ label: "Còn trống", clear: () => set("available", false) });
  draft.amenities.forEach((a) => activeTags.push({ label: AMENITY_LABEL[a], clear: () => toggleAmenity(a) }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 flex items-center justify-center shadow-xs">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <DialogTitle>Bộ lọc tìm kiếm bất động sản</DialogTitle>
            <p className="text-[11.5px] text-zinc-400 font-medium">Tùy chỉnh tiêu chí tìm kiếm theo nhu cầu của bạn</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {activeTags.length > 0 && (
            <button
              onClick={() => {
                setDraft(EMPTY_FILTERS);
                onResetFilters();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold text-rose-500 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors"
              title="Xóa tất cả tiêu chí đã chọn"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xóa bộ lọc</span>
            </button>
          )}
          <DialogClose onClick={() => onOpenChange(false)} />
        </div>
      </DialogHeader>

      <DialogContent className="pb-28">
        {/* Tiêu chí đã chọn */}
        {activeTags.length > 0 && (
          <div className="p-3 bg-zinc-50 dark:bg-zinc-900/60 rounded-2xl border border-zinc-100 dark:border-zinc-800">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1 mb-2">
              <Tag className="w-3 h-3" />
              Đã chọn ({activeTags.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {activeTags.map((tag) => (
                <span
                  key={tag.label}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-bold bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 shadow-xs"
                >
                  {tag.label}
                  <button onClick={tag.clear} className="text-zinc-400 hover:text-rose-500 transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ── 1. Khu vực (danh mục từ BE: GET /cities, /districts) ── */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-zinc-900 dark:text-white" />
            <h3 className="text-[14px] font-bold text-zinc-900 dark:text-white">Khu vực (Tỉnh / Quận)</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Tỉnh / Thành phố</label>
              <CustomSelect
                options={[{ value: "", label: "Tất cả Tỉnh/Thành" }, ...(cities.data ?? []).map((c) => ({ value: c.id, label: c.name }))]}
                value={draft.cityId}
                onChange={(v) => setDraft((p) => ({ ...p, cityId: v, districtId: "" }))}
                placeholder={cities.isLoading ? "Đang tải…" : "Chọn Tỉnh / Thành"}
              />
            </div>
            <div>
              <label className={labelCls}>Quận / Huyện</label>
              <CustomSelect
                options={[
                  { value: "", label: draft.cityId ? "Tất cả Quận/Huyện" : "Chọn tỉnh trước" },
                  ...(districts.data ?? []).map((d) => ({ value: d.id, label: d.name })),
                ]}
                value={draft.districtId}
                onChange={(v) => set("districtId", v)}
                placeholder="Chọn Quận / Huyện"
              />
            </div>
          </div>
        </div>

        {/* ── 2. Nhu cầu & loại BĐS ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
          <div>
            <label className={labelCls}>Nhu cầu giao dịch</label>
            <div className="flex gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
              {([
                ["", "Tất cả"],
                ["rent", "Cho thuê"],
                ["buy", "Cần bán"],
              ] as const).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setDraft((p) => ({ ...p, listingType: k, priceRange: "" }))}
                  className={segBtn(draft.listingType === k)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className={labelCls}>Loại bất động sản</label>
            <CustomSelect
              options={[{ value: "", label: "Tất cả loại BĐS" }, ...PROPERTY_TYPES_OPTIONS]}
              value={draft.propertyType}
              onChange={(v) => set("propertyType", v)}
              placeholder="Tất cả loại BĐS"
            />
          </div>
        </div>

        {/* ── 3. Khoảng giá (minPrice / maxPrice) ── */}
        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
          <label className={`${labelCls} flex items-center gap-1.5`}>
            <Banknote className="w-3.5 h-3.5" />
            Khoảng giá ({draft.listingType === "buy" ? "giá bán" : "giá thuê / tháng"})
          </label>
          <div className="flex flex-wrap gap-1.5">
            {priceRanges.map((range) => {
              const val = `${range.min}-${range.max}`;
              const sel = draft.priceRange === val;
              return (
                <button
                  key={range.label}
                  onClick={() => set("priceRange", sel ? "" : val)}
                  className={`px-3.5 py-1.5 rounded-xl text-[12px] font-bold transition-all border ${
                    sel
                      ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 border-zinc-950 dark:border-white shadow-xs"
                      : "bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200/80 dark:border-zinc-700/80 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400"
                  }`}
                >
                  {range.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── 4. Diện tích, số phòng ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
          <div>
            <label className={`${labelCls} flex items-center gap-1.5`}>
              <Ruler className="w-3.5 h-3.5" />
              Diện tích (m²)
            </label>
            <div className="flex items-center gap-1.5">
              <input type="number" min={0} inputMode="decimal" placeholder="Từ" value={draft.minArea} onChange={(e) => set("minArea", e.target.value)} className={numInput} />
              <span className="text-zinc-400">–</span>
              <input type="number" min={0} inputMode="decimal" placeholder="Đến" value={draft.maxArea} onChange={(e) => set("maxArea", e.target.value)} className={numInput} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Phòng ngủ (tối thiểu)</label>
            <div className="flex rounded-xl bg-zinc-100 dark:bg-zinc-800 p-1">
              {["", "1", "2", "3", "4"].map((n) => (
                <button key={n} onClick={() => set("minBedrooms", n)} className={segBtn(draft.minBedrooms === n)}>
                  {n === "" ? "Tất cả" : `${n}+`}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className={labelCls}>Phòng tắm (tối thiểu)</label>
            <div className="flex rounded-xl bg-zinc-100 dark:bg-zinc-800 p-1">
              {["", "1", "2", "3"].map((n) => (
                <button key={n} onClick={() => set("minBathrooms", n)} className={segBtn(draft.minBathrooms === n)}>
                  {n === "" ? "Tất cả" : `${n}+`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── 5. Tiện ích (11 mã BE) + còn trống ── */}
        <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
          <label className={`${labelCls} flex items-center gap-1.5`}>
            <Sparkles className="w-3.5 h-3.5" />
            Tiện ích (tin phải có đủ các tiện ích đã chọn)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {BE_AMENITIES.map((code) => {
              const sel = draft.amenities.includes(code);
              return (
                <button
                  key={code}
                  onClick={() => toggleAmenity(code)}
                  className={`px-3 py-1.5 rounded-xl text-[11.5px] font-medium border transition-all ${
                    sel
                      ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-zinc-950 dark:border-white font-bold shadow-xs"
                      : "bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400"
                  }`}
                >
                  {AMENITY_LABEL[code]}
                </button>
              );
            })}
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={draft.available}
              onChange={(e) => set("available", e.target.checked)}
              className="w-4 h-4 accent-zinc-900 dark:accent-white"
            />
            <span className="text-[13px] font-semibold text-zinc-800 dark:text-zinc-200">Chỉ hiện tin còn trống</span>
            <span className="text-[11.5px] text-zinc-400">(bỏ tin đang giữ chỗ, đã đặt cọc, đã cho thuê)</span>
          </label>
        </div>
      </DialogContent>

      <DialogFooter>
        <span className="text-[12.5px] text-zinc-500 dark:text-zinc-400 font-medium">
          Đang có <strong className="text-zinc-900 dark:text-white font-extrabold">{filteredCount}</strong> kết quả
        </span>
        <Button
          onClick={() => {
            onApplyFilters(draft);
            onOpenChange(false);
          }}
          className="rounded-2xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-extrabold px-6 h-11 shadow-lg hover:shadow-xl transition-all flex items-center gap-2 text-[13.5px]"
        >
          <Search className="w-4 h-4" />
          <span>Áp dụng bộ lọc</span>
        </Button>
      </DialogFooter>
    </Dialog>
  );
};
