"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MapPin,
  DollarSign,
  Home,
  Image as ImageIcon,
  X,
  Loader2,
  Crosshair,
  Sparkles,
  Ruler,
  Info,
} from "lucide-react";
import { MapContainer, TileLayer, Marker, Polygon, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import {
  findCityGeometry,
  findDistrictGeometry,
  outerRingsLatLng,
  useAdminBoundaries,
  WORLD_RING,
  type AdminGeometry,
} from "@/features/properties/lib/adminBoundaries";
import {
  AMENITY_LABEL,
  BE_AMENITIES,
  LISTING_TYPE_LABEL,
  MIN_RENT_PRICE_VND,
  useCities,
  useCreateListing,
  useDistricts,
  useUpdateListing,
  type BeAmenity,
  type BeListingKind,
  type BeListingType,
  type ListingInput,
  type ManagedProperty,
} from "@/features/listings/api/listings.api";
import { useAuth } from "@/features/auth/context/AuthContext";
import { toast, toastError } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { CustomSelect } from "@/components/ui/select";
import { RESTRICTED_HINT, useLandlordRestricted } from "@/features/maintenance/components/MaintenanceRestrictionBanner";

// Icon ghim mặc định của Leaflet (đường dẫn ảnh bị hỏng khi đóng gói)
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Giới hạn ảnh của BE (LISTING_IMAGE_MAX_COUNT / _MAX_BYTES / _TYPES)
const MAX_IMAGES = 10;
const MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const DEPOSIT_RATE = 0.1;

const inputCls =
  "w-full px-3.5 h-11 rounded-xl border border-border bg-background text-[13.5px] text-foreground outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground disabled:opacity-60 disabled:cursor-not-allowed";
const labelCls = "text-[12px] font-medium text-muted-foreground mb-1.5 flex items-center gap-1";

const Section = ({ icon: Icon, title, children }: { icon: typeof Home; title: string; children: React.ReactNode }) => (
  <section className="rounded-[20px] bg-card ring-1 ring-border/70 p-5 space-y-4">
    <h3 className="flex items-center gap-2 text-[14px] font-semibold">
      <Icon className="w-4 h-4 text-muted-foreground" /> {title}
    </h3>
    {children}
  </section>
);

const Chip = ({
  active,
  onClick,
  disabled,
  children,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={cn(
      "px-3 h-8 rounded-full text-[12px] font-medium border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
      active ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:border-foreground/40",
    )}
  >
    {children}
  </button>
);

const MapClick = ({ onPick }: { onPick: (p: [number, number]) => void }) => {
  useMapEvents({ click: (e) => onPick([+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)]) });
  return null;
};
/** Khung bản đồ 0×0 (chưa dàn trang xong) mà thu phóng thì Leaflet tính ra tọa độ NaN và ném lỗi → bỏ qua */
const hasSize = (map: L.Map) => {
  const s = map.getSize();
  return s.x > 0 && s.y > 0;
};
/** Ghim ra ngoài khung đang xem (vd. mở form sửa tin) thì đưa bản đồ tới ghim; bấm trong khung thì không nhảy */
const MapRecenter = ({ pos }: { pos: [number, number] }) => {
  const map = useMap();
  const [lat, lng] = pos;
  useEffect(() => {
    if (!hasSize(map)) return;
    if (!map.getBounds().contains([lat, lng])) map.setView([lat, lng], Math.max(map.getZoom(), 14));
  }, [map, lat, lng]);
  return null;
};
/** Vừa chọn tỉnh / quận (fitKey đổi) → thu phóng vừa khít vùng đó */
const MapFitRegion = ({ rings, fitKey }: { rings: [number, number][][] | null; fitKey: number }) => {
  const map = useMap();
  useEffect(() => {
    if (!fitKey || !rings?.length || !hasSize(map)) return;
    map.fitBounds(L.latLngBounds(rings.flat()), { padding: [16, 16], maxZoom: 15 });
  }, [map, fitKey, rings]);
  return null;
};

/** 25000000 → "25.000.000" */
const formatMoney = (n: number) => n.toLocaleString("vi-VN");
/** Đọc nhanh: 25000000 → "25 triệu", 2500000000 → "2,5 tỷ" */
const readMoney = (n: number) =>
  n >= 1e9
    ? `${(n / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} tỷ`
    : n >= 1e6
      ? `${(n / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} triệu`
      : `${(n / 1e3).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} nghìn`;

const validImage = (f: File) => IMAGE_TYPES.includes(f.type) && f.size <= MAX_BYTES;
/** "" → null (xóa giá trị); số → số */
const roomsOrNull = (v: string) => (v.trim() === "" ? null : Number(v));

/** Tâm khung bao của một vùng ranh giới (GADM, khớp tỉnh/quận của BE) */
const geometryCenter = (g: AdminGeometry): [number, number] => {
  const pts = outerRingsLatLng(g).flat();
  const lats = pts.map((p) => p[0]);
  const lngs = pts.map((p) => p[1]);
  return [(Math.min(...lats) + Math.max(...lats)) / 2, (Math.min(...lngs) + Math.max(...lngs)) / 2];
};

export interface PostListingResult {
  listing: ManagedProperty;
  failedImages: string[];
}

interface PostListingFormProps {
  onSuccess: (result: PostListingResult) => void;
  /** Có thì hiện nút Hủy (dùng trong modal) */
  onCancel?: () => void;
  /** Vùng nội dung cuộn riêng, chân form dính đáy (dùng trong modal) */
  scrollBody?: boolean;
  /** Có thì form ở chế độ SỬA tin này (PATCH /listings/:id) */
  initial?: ManagedProperty;
}

/**
 * Form đăng / sửa tin — chỉ các trường BE nhận (CreateListingDto):
 * loại tin, tiêu đề, mô tả, loại BĐS, giá, diện tích, số phòng, địa chỉ + tỉnh/quận (id), tiện ích (11 mã), tọa độ, ảnh.
 * Tiền cọc BE tự tính 10% giá thuê.
 */
export const PostListingForm = ({ onSuccess, onCancel, scrollBody, initial }: PostListingFormProps) => {
  const create = useCreateListing();
  const { blocked } = useLandlordRestricted();
  const restricted = blocked && !initial;
  const update = useUpdateListing();
  const mutation = initial ? update : create;
  const existingImages = (initial?.images ?? []).filter((u) => !u.includes("listing-placeholder"));

  // Chọn tỉnh / quận → bản đồ bay tới tâm vùng thật (đủ 79 quận/huyện của BE); file ranh giới chưa tải xong thì bản đồ đứng yên
  const boundaries = useAdminBoundaries();
  const centerOf = (cityName?: string, districtName?: string): [number, number] | undefined => {
    const g = findDistrictGeometry(boundaries.data, cityName, districtName) ?? findCityGeometry(boundaries.data, cityName);
    return g ? geometryCenter(g) : undefined;
  };

  const [listingType, setListingType] = useState<BeListingKind>(initial?.listingType ?? "RENT");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [propertyType, setPropertyType] = useState<BeListingType | "">(initial?.propertyType ?? "");
  const [area, setArea] = useState(initial ? String(initial.area) : "");
  const [bedrooms, setBedrooms] = useState(initial?.bedrooms != null ? String(initial.bedrooms) : "");
  const [bathrooms, setBathrooms] = useState(initial?.bathrooms != null ? String(initial.bathrooms) : "");
  const [price, setPrice] = useState(initial ? String(initial.priceVnd) : "");
  const [pickedCityId, setCityId] = useState(initial?.cityId ?? "");
  const [districtId, setDistrictId] = useState(initial?.districtId ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [pos, setPos] = useState<[number, number]>(() =>
    initial ? [initial.lat, initial.lng] : (centerOf("Hà Nội") ?? [21.0285, 105.8542]),
  );
  const [amenities, setAmenities] = useState<BeAmenity[]>(initial?.amenityCodes ?? []);
  const [files, setFiles] = useState<File[]>([]);

  const cities = useCities();
  // Tin mới chưa chọn tỉnh → mặc định Hà Nội (tính từ danh mục, không set state trong effect)
  const cityId = pickedCityId || (initial ? "" : (cities.data?.find((c) => c.name === "Hà Nội")?.id ?? cities.data?.[0]?.id ?? ""));
  const districts = useDistricts(cityId || undefined);

  // Khoanh vùng trên bản đồ: quận đang chọn (viền đậm, ngoài vùng làm mờ) + viền tỉnh nét đứt
  const cityName = cities.data?.find((c) => c.id === cityId)?.name;
  const districtName = districts.data?.find((d) => d.id === districtId)?.name;
  const cityGeom = findCityGeometry(boundaries.data, cityName);
  const regionGeom = findDistrictGeometry(boundaries.data, cityName, districtName) ?? cityGeom;
  const regionRings = useMemo(() => (regionGeom ? outerRingsLatLng(regionGeom) : null), [regionGeom]);
  const cityRings = useMemo(
    () => (cityGeom && regionGeom !== cityGeom ? outerRingsLatLng(cityGeom) : null),
    [cityGeom, regionGeom],
  );
  const [fitKey, setFitKey] = useState(0);

  const slots = MAX_IMAGES - existingImages.length - files.length;
  const priceVnd = Number(price) || 0;
  const deposit = listingType === "RENT" ? Math.round(priceVnd * DEPOSIT_RATE) : null;

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const picked = Array.from(list);
    const bad = picked.find((f) => !validImage(f));
    if (bad) toast.error("Ảnh không hợp lệ", { description: `“${bad.name}”: chỉ nhận JPG, PNG, WEBP tối đa 5 MB.` });
    setFiles((prev) => [...prev, ...picked.filter(validImage)].slice(0, prev.length + Math.max(0, slots)));
  };

  const { user } = useAuth();
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fail = (title: string, description?: string) => void toast.error(title, { description });
    if (!initial && !user?.phone?.trim())
      return fail(
        "Chưa khai báo số điện thoại",
        "Bạn phải khai báo số điện thoại trong hồ sơ để người dùng có thể liên hệ trước khi đăng tin.",
      );
    if (title.trim().length < 5) return fail("Tiêu đề quá ngắn", "Tiêu đề cần 5–200 ký tự.");
    if (!propertyType) return fail("Chưa chọn loại BĐS");
    if (!cityId || !districtId) return fail("Chưa chọn khu vực", "Chọn tỉnh / thành và quận / huyện.");
    if (!address.trim()) return fail("Chưa nhập địa chỉ cụ thể");
    if (!(Number(area) > 0)) return fail("Diện tích phải lớn hơn 0");
    if (!(priceVnd > 0)) return fail("Giá phải lớn hơn 0");
    if (listingType === "RENT" && priceVnd < MIN_RENT_PRICE_VND)
      return fail("Giá thuê quá thấp", `Giá thuê tối thiểu ${MIN_RENT_PRICE_VND.toLocaleString("vi-VN")} ₫/tháng.`);

    const input: ListingInput = {
      title: title.trim(),
      description: description.trim() || undefined,
      propertyType,
      priceVnd,
      areaM2: Number(area),
      bedrooms: roomsOrNull(bedrooms),
      bathrooms: roomsOrNull(bathrooms),
      address: address.trim(),
      cityId,
      districtId,
      amenities,
      lat: pos[0],
      lng: pos[1],
    };

    const done = (result: PostListingResult) => {
      if (result.failedImages.length)
        toast.warning("Một số ảnh chưa tải lên được", { description: result.failedImages.join(", ") });
      onSuccess(result);
    };
    const onError = (err: unknown) => toastError(err, initial ? "Không lưu được tin" : "Không đăng được tin");

    if (initial) {
      // PATCH chỉ gửi trường đã đổi (không gửi listingType — BE không cho sửa)
      const before: ListingInput = {
        title: initial.title,
        description: initial.description || undefined,
        propertyType: initial.propertyType,
        priceVnd: initial.priceVnd,
        areaM2: initial.area,
        bedrooms: initial.bedrooms,
        bathrooms: initial.bathrooms,
        address: initial.address,
        cityId: initial.cityId,
        districtId: initial.districtId,
        amenities: initial.amenityCodes,
        lat: initial.lat,
        lng: initial.lng,
      };
      const changes = Object.fromEntries(
        (Object.keys(input) as (keyof ListingInput)[])
          .filter((k) => JSON.stringify(input[k]) !== JSON.stringify(before[k]))
          .map((k) => [k, input[k]]),
      ) as Partial<ListingInput>;
      // BE bắt cặp: đổi tỉnh/quận thì gửi cả hai; đổi tọa độ thì gửi cả lat, lng
      if ("cityId" in changes || "districtId" in changes) Object.assign(changes, { cityId, districtId });
      if ("lat" in changes || "lng" in changes) Object.assign(changes, { lat: pos[0], lng: pos[1] });
      // Tin mới tạo không có số phòng: bỏ null không đổi
      if (changes.bedrooms === null && initial.bedrooms == null) delete changes.bedrooms;
      if (changes.bathrooms === null && initial.bathrooms == null) delete changes.bathrooms;
      if (!Object.keys(changes).length && !files.length) return fail("Chưa có thay đổi nào");
      update.mutate({ id: initial.id, changes, files }, { onSuccess: done, onError });
      return;
    }

    create.mutate({ input: { ...input, listingType }, files }, { onSuccess: done, onError });
  };

  return (
    <form onSubmit={handleSubmit} className={cn(scrollBody && "flex min-h-0 flex-1 flex-col")}>
      <div className={cn("space-y-4", scrollBody && "min-h-0 flex-1 overflow-y-auto px-6 py-5")}>
        <p className="flex items-start gap-2 rounded-2xl bg-secondary px-4 py-3 text-[12px] leading-relaxed text-muted-foreground">
          <Info className="w-4 h-4 shrink-0 mt-px" />
          <span>
            Tin mới cần quản trị viên <b>duyệt</b> trước khi hiển thị.
            {initial && (
              <>
                {" "}
                Sửa <b>tiêu đề, mô tả, loại, địa chỉ, vị trí</b> hoặc <b>thêm ảnh</b> → tin về <b>Chờ duyệt</b>; chỉ sửa giá, diện tích, số phòng, tiện ích thì giữ trạng thái duyệt.
              </>
            )}
          </span>
        </p>

        {/* ── Thông tin cơ bản ── */}
        <Section icon={Home} title="Thông tin cơ bản">
          <div>
            <label className={labelCls}>Loại tin {initial && "(không sửa được sau khi đăng)"}</label>
            <div className="flex gap-2">
              {([
                ["RENT", "Cho thuê"],
                ["SALE", "Cần bán"],
              ] as const).map(([k, label]) => (
                <Chip key={k} active={listingType === k} disabled={!!initial} onClick={() => setListingType(k)}>
                  {label}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <label className={labelCls}>
              Tiêu đề tin đăng * <span className="ml-auto tabular-nums">{title.length}/200</span>
            </label>
            <input required minLength={5} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Studio hiện đại gần ĐH Quốc Gia" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Loại BĐS *</label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(LISTING_TYPE_LABEL) as BeListingType[]).map((t) => (
                <Chip key={t} active={propertyType === t} onClick={() => setPropertyType(t)}>
                  {LISTING_TYPE_LABEL[t]}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <label className={labelCls}>
              Mô tả bất động sản <span className="ml-auto tabular-nums">{description.length}/5000</span>
            </label>
            <textarea rows={4} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Mô tả về phòng, nội thất, vị trí, tiện ích xung quanh..." className={cn(inputCls, "h-auto py-2.5 resize-none")} />
          </div>
        </Section>

        {/* ── Thông số ── */}
        <Section icon={Ruler} title="Thông số">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Diện tích (m²) *</label>
              <input required type="number" step="0.01" min="0.01" value={area} onChange={(e) => setArea(e.target.value)} placeholder="28" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Phòng ngủ</label>
              <input type="number" min="0" max="50" value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} placeholder="0 = studio" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Phòng tắm</label>
              <input type="number" min="0" max="50" value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} placeholder="1" className={inputCls} />
            </div>
          </div>
        </Section>

        {/* ── Giá & vị trí ── */}
        <Section icon={DollarSign} title="Giá & vị trí">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>{listingType === "RENT" ? "Giá thuê / tháng *" : "Giá bán *"}</label>
              {/* Ô tiền: hiện "200.000 đ" khi gõ; state `price` chỉ giữ chữ số, gửi BE số nguyên */}
              <div className="relative">
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={19}
                  value={price ? formatMoney(Number(price)) : ""}
                  onChange={(e) => setPrice(e.target.value.replace(/\D/g, "").replace(/^0+/, ""))}
                  placeholder={listingType === "RENT" ? "Tối thiểu 500.000" : "2.500.000.000"}
                  className={cn(inputCls, "pr-9 tabular-nums")}
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[13.5px] text-muted-foreground">đ</span>
              </div>
              {priceVnd > 0 && <p className="mt-1 text-[11.5px] text-muted-foreground">≈ {readMoney(priceVnd)}</p>}
            </div>
            <div>
              <label className={labelCls}>Tiền cọc (tự tính 10%)</label>
              <div className={cn(inputCls, "flex items-center justify-between bg-secondary tabular-nums")}>
                {deposit == null ? (
                  <span>Tin bán không nhận đặt cọc</span>
                ) : (
                  <>
                    <span>{deposit > 0 ? formatMoney(deposit) : "0"}</span>
                    <span className="text-muted-foreground">đ</span>
                  </>
                )}
              </div>
              {deposit != null && deposit > 0 && <p className="mt-1 text-[11.5px] text-muted-foreground">≈ {readMoney(deposit)}</p>}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Tỉnh / Thành phố *</label>
              <CustomSelect
                placement="auto"
                value={cityId}
                placeholder={cities.isLoading ? "Đang tải..." : "Chọn tỉnh..."}
                onChange={(v) => {
                  setCityId(v);
                  setDistrictId("");
                  const c = centerOf(cities.data?.find((x) => x.id === v)?.name);
                  if (c) setPos(c);
                  setFitKey((k) => k + 1);
                }}
                options={(cities.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
              />
            </div>
            <div>
              <label className={labelCls}>Quận / Huyện *</label>
              <CustomSelect
                placement="auto"
                value={districtId}
                placeholder={!cityId ? "Chọn tỉnh trước" : districts.isLoading ? "Đang tải..." : "Chọn quận..."}
                onChange={(v) => {
                  setDistrictId(v);
                  const c = centerOf(cityName, districts.data?.find((x) => x.id === v)?.name);
                  if (c) setPos(c);
                  setFitKey((k) => k + 1);
                }}
                options={(districts.data ?? []).map((d) => ({ value: d.id, label: d.name }))}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>
              <MapPin size={11} /> Địa chỉ cụ thể * (số nhà, ngõ, đường, phường)
            </label>
            <input required maxLength={300} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="VD: Ngõ 12 Phố Vọng, Phường Đồng Tâm" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>
              <Crosshair size={11} /> Vị trí trên bản đồ * — bấm vào bản đồ để đặt ghim
            </label>
            <MapContainer center={pos} zoom={14} className="h-64 w-full rounded-xl z-0" scrollWheelZoom>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
              {regionRings && (
                <>
                  {/* Làm mờ phần ngoài vùng đang chọn */}
                  <Polygon
                    key={`mask-${cityName}-${districtName}`}
                    positions={[WORLD_RING, ...regionRings]}
                    interactive={false}
                    pathOptions={{ stroke: false, fillColor: "#18181b", fillOpacity: 0.18 }}
                  />
                  {/* Viền tỉnh nét đứt khi đang chọn một quận */}
                  {cityRings && (
                    <Polygon
                      key={`city-${cityName}`}
                      positions={cityRings}
                      interactive={false}
                      pathOptions={{ color: "#18181b", weight: 1.2, opacity: 0.45, dashArray: "4, 6", fill: false }}
                    />
                  )}
                  {/* Viền vùng đang chọn */}
                  <Polygon
                    key={`region-${cityName}-${districtName}`}
                    positions={regionRings}
                    interactive={false}
                    pathOptions={{ color: "#e11d48", weight: 2.5, opacity: 0.9, fill: false, lineJoin: "round" }}
                  />
                </>
              )}
              <Marker position={pos} />
              <MapClick onPick={setPos} />
              <MapRecenter pos={pos} />
              <MapFitRegion rings={regionRings} fitKey={fitKey} />
            </MapContainer>
            <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
              {pos[0]}, {pos[1]}
            </p>
          </div>
        </Section>

        {/* ── Tiện ích (11 mã BE) ── */}
        <Section icon={Sparkles} title={`Tiện ích (${amenities.length}/${BE_AMENITIES.length})`}>
          <div className="flex flex-wrap gap-2">
            {BE_AMENITIES.map((code) => (
              <Chip
                key={code}
                active={amenities.includes(code)}
                onClick={() => setAmenities((prev) => (prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]))}
              >
                {AMENITY_LABEL[code]}
              </Chip>
            ))}
          </div>
        </Section>

        {/* ── Hình ảnh ── */}
        <Section icon={ImageIcon} title={`Hình ảnh (${existingImages.length + files.length}/${MAX_IMAGES})`}>
          {(existingImages.length > 0 || files.length > 0) && (
            <div className="grid grid-cols-5 gap-2">
              {existingImages.map((src, i) => (
                <div key={src} className="relative aspect-square rounded-xl overflow-hidden bg-secondary ring-1 ring-border">
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  {i === 0 && <span className="absolute bottom-1 left-1 px-1.5 rounded bg-black/60 text-white text-[9px] font-semibold">Ảnh bìa</span>}
                </div>
              ))}
              {previews.map((src, i) => (
                <div key={src} className="relative aspect-square rounded-xl overflow-hidden bg-secondary">
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  {i === 0 && !existingImages.length && (
                    <span className="absolute bottom-1 left-1 px-1.5 rounded bg-black/60 text-white text-[9px] font-semibold">Ảnh bìa</span>
                  )}
                  <span className="absolute top-1 left-1 px-1.5 rounded bg-emerald-600/90 text-white text-[9px] font-semibold">Mới</span>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Bỏ ảnh"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {slots > 0 && (
            <label className="block border-2 border-dashed border-border rounded-xl p-5 text-center hover:border-foreground/40 transition-colors cursor-pointer">
              <input
                type="file"
                multiple
                accept={IMAGE_TYPES.join(",")}
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <ImageIcon size={20} className="text-muted-foreground mx-auto mb-1.5" />
              <p className="text-[13px]">
                <span className="font-semibold underline underline-offset-2">Chọn ảnh</span> — còn {slots} ảnh
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Tối đa {MAX_IMAGES} ảnh/tin · JPG, PNG, WEBP · mỗi ảnh 5 MB · ảnh đầu là ảnh bìa
              </p>
            </label>
          )}
        </Section>
      </div>

      <div className={cn("flex items-center justify-end gap-2 pt-4", scrollBody && "border-t border-border bg-card px-6 py-4")}>
        {onCancel && (
          <button type="button" onClick={onCancel} className="px-4 h-11 rounded-full text-[13px] font-medium hover:bg-secondary cursor-pointer">
            Hủy
          </button>
        )}
        {restricted && <p className="mr-auto max-w-sm text-[12px] text-rose-600 dark:text-rose-300">{RESTRICTED_HINT}</p>}
        <button
          type="submit"
          disabled={mutation.isPending || restricted}
          className="flex items-center justify-center gap-2 px-6 h-11 rounded-full bg-primary text-primary-foreground text-[13.5px] font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
        >
          {mutation.isPending && <Loader2 size={16} className="animate-spin" />}
          {mutation.isPending ? "Đang lưu..." : initial ? "Lưu thay đổi" : "Gửi tin để duyệt"}
        </button>
      </div>
    </form>
  );
};
