import { ArrowRight } from "lucide-react";
import type { Property } from "@/features/properties/data/mockProperties";
import { pricePerM2Label } from "@/features/properties/api/properties.api";

/**
 * Hàng cuối của card tin bán — đứng đúng chỗ nút "Đặt cọc" của tin thuê (cùng chiều cao h-10)
 * để hai loại card cao bằng nhau, không bị trống: đơn giá/m² + gợi ý xem chi tiết.
 */
export const SaleCardFooter = ({ property }: { property: Property }) => {
  if (property.listingType !== "buy") return null;
  const perM2 = pricePerM2Label(property);
  return (
    <div className="h-10 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 px-3.5 flex items-center justify-between text-[12.5px]">
      <span className="text-zinc-500 dark:text-zinc-400">
        {perM2 ? (
          <>
            Đơn giá <span className="font-semibold text-zinc-800 dark:text-zinc-200">{perM2}</span>
          </>
        ) : (
          "Tin bán"
        )}
      </span>
      <span className="flex items-center gap-1 font-semibold text-zinc-800 dark:text-zinc-200 group-hover:gap-1.5 transition-all">
        Xem chi tiết <ArrowRight className="w-3.5 h-3.5" />
      </span>
    </div>
  );
};
