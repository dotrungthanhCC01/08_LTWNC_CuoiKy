import "server-only";
import type { BeListing } from "@/features/listings/api/listings.api";
import type { ApiEnvelope } from "@/lib/axios";

/**
 * Lấy dữ liệu tin đăng PHÍA SERVER (Server Component, generateMetadata, sitemap) bằng fetch có cache của Next.js.
 * Chỉ dùng cho SEO (title, mô tả, ảnh chia sẻ, JSON-LD, sitemap); giao diện vẫn lấy dữ liệu bằng React Query như cũ.
 * BE không chạy thì trả null / [] để trang vẫn render được (metadata mặc định).
 */
const API_URL =
  process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/** ISR: tin đăng được làm mới tối đa mỗi 60 giây */
export const LISTING_REVALIDATE_SECONDS = 60;

const getJson = async <T>(path: string, revalidate: number): Promise<ApiEnvelope<T> | null> => {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      next: { revalidate, tags: ["listings"] },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return (await res.json()) as ApiEnvelope<T>;
  } catch {
    return null;
  }
};

export const fetchListing = async (id: string): Promise<BeListing | null> =>
  (await getJson<BeListing>(`/listings/${encodeURIComponent(id)}`, LISTING_REVALIDATE_SECONDS))?.data ?? null;

/** Tin đang hiển thị công khai cho sitemap (tối đa 5 trang × 50 tin) */
export const fetchPublicListingsForSitemap = async (): Promise<Pick<BeListing, "id" | "createdAt" | "updatedAt">[]> => {
  const out: BeListing[] = [];
  for (let page = 1; page <= 5; page++) {
    const res = await getJson<BeListing[]>(`/listings?page=${page}&pageSize=50&sort=newest`, 3600);
    if (!res) break;
    out.push(...res.data);
    if (res.data.length < 50 || (res.meta.totalPages !== undefined && page >= res.meta.totalPages)) break;
  }
  return out;
};

const vnd = (v: number) => `${new Intl.NumberFormat("vi-VN").format(v)} ₫`;

export const listingDescription = (l: BeListing) => {
  const kind = l.listingType === "SALE" ? "Bán" : "Cho thuê";
  const price = l.listingType === "SALE" ? vnd(l.priceVnd) : `${vnd(l.priceVnd)}/tháng`;
  const place = [l.district, l.city].filter(Boolean).join(", ");
  return `${kind} · ${price} · ${l.areaM2} m² · ${place}`;
};

export const listingImage = (l: BeListing): string | undefined => l.coverImageUrl ?? l.images?.[0]?.url;

/** JSON-LD schema.org: tin đăng = Offer cho một Accommodation (căn hộ / nhà / phòng) */
export const listingJsonLd = (l: BeListing) => ({
  "@context": "https://schema.org",
  "@type": "Offer",
  name: l.title,
  description: l.description ?? listingDescription(l),
  url: `${SITE_URL}/properties/${l.id}`,
  image: listingImage(l),
  price: l.priceVnd,
  priceCurrency: "VND",
  businessFunction: l.listingType === "SALE" ? "http://purl.org/goodrelations/v1#Sell" : "http://purl.org/goodrelations/v1#LeaseOut",
  availability: l.status === "AVAILABLE" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
  itemOffered: {
    "@type": "Accommodation",
    name: l.title,
    floorSize: { "@type": "QuantitativeValue", value: l.areaM2, unitCode: "MTK" },
    ...(l.bedrooms != null ? { numberOfBedrooms: l.bedrooms } : {}),
    ...(l.bathrooms != null ? { numberOfBathroomsTotal: l.bathrooms } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: l.address ?? undefined,
      addressLocality: l.district,
      addressRegion: l.city,
      addressCountry: "VN",
    },
    geo: { "@type": "GeoCoordinates", latitude: l.lat, longitude: l.lng },
  },
});
