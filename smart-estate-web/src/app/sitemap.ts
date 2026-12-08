import type { MetadataRoute } from "next";
import { fetchPublicListingsForSitemap, SITE_URL } from "@/features/properties/api/listing.server";

/** /sitemap.xml: trang công khai + mọi tin đang hiển thị (không gồm /home: trang đó noindex, xem app/(home)/home/page.tsx). Làm mới mỗi giờ; BE không chạy thì chỉ có trang tĩnh. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/properties`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/properties?type=rent`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/properties?type=buy`, changeFrequency: "daily", priority: 0.8 },
  ];

  const listings = await fetchPublicListingsForSitemap();
  const listingPages: MetadataRoute.Sitemap = listings.map((l) => ({
    url: `${SITE_URL}/properties/${l.id}`,
    lastModified: l.updatedAt ?? l.createdAt,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticPages, ...listingPages];
}
