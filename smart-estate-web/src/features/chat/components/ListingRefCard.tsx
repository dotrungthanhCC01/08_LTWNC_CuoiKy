"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Building2, ChevronRight, Loader2 } from "lucide-react";
import { fetchListing, isListingId } from "@/features/listings/api/listings.api";
import { cn } from "@/lib/utils";

const vnd = (n: number) => `${n.toLocaleString("vi-VN")} đ`;

/**
 * Lấy thông tin tin đăng cho thẻ trong chat. Dùng chung khóa cache với trang chi tiết tin;
 * nhớ 10 phút để nhiều thẻ cùng một tin hay mở lại trang không gọi API lại (gateway giới hạn số yêu cầu mỗi phút).
 */
export const useListingRef = (id: string | undefined) =>
  useQuery({
    queryKey: ["listings", "detail", id],
    queryFn: () => fetchListing(id!),
    enabled: !!id && isListingId(id),
    staleTime: 600_000,
    retry: false,
  });

/** Thẻ tin đăng (ảnh, tên, giá, địa chỉ); bấm vào mở trang tin. Tin đã gỡ/ẩn thì báo, không cho bấm. */
export const ListingRefCard = ({ listingId, compact = false }: { listingId: string; compact?: boolean }) => {
  const { data, isLoading, isError } = useListingRef(listingId);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2.5 text-[12px] text-muted-foreground">
        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang tải tin đăng…
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-dashed border-border bg-card px-3 py-2.5 text-[12px] text-muted-foreground">
        <Building2 className="w-3.5 h-3.5" /> Tin không còn tồn tại
      </div>
    );
  }

  const cover = data.images[0];
  const place = [data.address, data.district].filter(Boolean).join(", ");
  return (
    <Link
      href={`/properties/${data.id}`}
      className={cn(
        "flex items-center gap-3 rounded-2xl border border-border bg-card text-foreground no-underline transition-colors hover:bg-secondary",
        compact ? "p-2" : "p-2.5",
      )}
    >
      <span
        className={cn(
          "shrink-0 overflow-hidden rounded-xl bg-secondary flex items-center justify-center",
          compact ? "w-11 h-11" : "w-16 h-14",
        )}
      >
        {cover ? (
          <img src={cover} alt="" className="w-full h-full object-cover" />
        ) : (
          <Building2 className="w-4 h-4 text-muted-foreground" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold">{data.title}</span>
        <span className="block text-[12.5px] font-bold text-[#86402F]">
          {vnd(data.priceVnd)}
          {data.listingType === "RENT" ? "/tháng" : ""}
        </span>
        {!compact && place && <span className="block truncate text-[11.5px] text-muted-foreground">{place}</span>}
      </span>
      <span className="shrink-0 flex items-center text-[12px] font-medium text-muted-foreground">
        Xem tin <ChevronRight className="w-3.5 h-3.5" />
      </span>
    </Link>
  );
};
