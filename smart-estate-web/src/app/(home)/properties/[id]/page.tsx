import type { Metadata } from "next";
import { PropertyDetailClient } from "@/features/properties/pages/ClientPages";
import { fetchListing, listingDescription, listingImage } from "@/features/properties/api/listing.server";

/**
 * Chi tiết tin: ISR. Không sinh sẵn lúc build (BE có thể chưa chạy) → generateStaticParams trả [] để trang được
 * tạo ở lần truy cập đầu rồi cache, làm mới nền tối đa mỗi 60 giây. Phần server lo SEO (metadata ở đây,
 * JSON-LD ở slot app/@seo); giao diện (bản đồ, ảnh, đặt cọc…) vẫn render ở client bằng React Query như cũ.
 */
export const revalidate = 60;

export function generateStaticParams(): { id: string }[] {
  return [];
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await fetchListing(id);
  if (!listing) return { title: "Chi tiết bất động sản" };

  const description = listingDescription(listing);
  const image = listingImage(listing);
  return {
    title: listing.title,
    description,
    alternates: { canonical: `/properties/${listing.id}` },
    openGraph: {
      type: "website",
      title: listing.title,
      description,
      url: `/properties/${listing.id}`,
      images: image ? [{ url: image, alt: listing.title }] : undefined,
    },
  };
}

export default function Page() {
  return <PropertyDetailClient />;
}
