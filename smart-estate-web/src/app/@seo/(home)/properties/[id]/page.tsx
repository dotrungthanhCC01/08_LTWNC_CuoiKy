import { fetchListing, listingJsonLd } from "@/features/properties/api/listing.server";

/**
 * JSON-LD của trang chi tiết tin, render ở slot @seo của root layout (NGOÀI <Providers>, vốn chỉ render ở client)
 * để thẻ <script type="application/ld+json"> nằm sẵn trong HTML server trả về — bot không cần chạy JS.
 * Cùng chu kỳ ISR với trang chi tiết.
 */
export const revalidate = 60;

export function generateStaticParams(): { id: string }[] {
  return [];
}

export default async function ListingJsonLd({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = await fetchListing(id);
  if (!listing) return null;
  return (
    <script
      type="application/ld+json"
      // Escape "<" để chuỗi JSON không đóng được thẻ <script> (chống XSS)
      dangerouslySetInnerHTML={{ __html: JSON.stringify(listingJsonLd(listing)).replace(/</g, "\u003c") }}
    />
  );
}
