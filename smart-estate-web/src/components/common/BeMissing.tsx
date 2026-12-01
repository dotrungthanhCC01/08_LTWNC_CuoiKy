import { Construction } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Ghi chú trên giao diện: phần này BE chưa có dữ liệu / API.
 * Dùng khi tin lấy từ BE (`property.fromBe`) để thấy ngay chỗ còn thiếu, thay vì hiện số giả.
 *  - `inline`: nhãn nhỏ đặt cạnh / thay cho một giá trị
 *  - `block`: khung nét đứt thay cho cả một khu vực, kèm mô tả cần gì từ BE
 */
export const BeMissing = ({
  label,
  detail,
  variant = "inline",
  className,
}: {
  /** Tên trường / tính năng, vd. "Đánh giá", "SĐT chủ trọ" */
  label: string;
  /** BE cần thêm gì (hiện trong khung block hoặc tooltip của inline) */
  detail?: string;
  /** compact: chỉ hiện "BE chưa có", tên trường nằm trong tooltip (chỗ hẹp như card) */
  variant?: "inline" | "block" | "compact";
  className?: string;
}) =>
  variant === "compact" ? (
    <span
      title={`${label}: BE chưa có${detail ? ` — ${detail}` : ""}`}
      className={cn(
        "inline-flex shrink-0 cursor-help items-center gap-1 whitespace-nowrap rounded-md border border-dashed border-amber-400/80 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-amber-500/50 dark:bg-amber-950/40 dark:text-amber-300",
        className,
      )}
    >
      <Construction className="h-3 w-3 shrink-0" />
      BE chưa có
    </span>
  ) : variant === "inline" ? (
    <span
      title={detail ? `BE chưa có: ${detail}` : "BE chưa có dữ liệu này"}
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-dashed border-amber-400/80 bg-amber-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-700 dark:border-amber-500/50 dark:bg-amber-950/40 dark:text-amber-300",
        className,
      )}
    >
      <Construction className="h-3 w-3 shrink-0" />
      {label}: BE chưa có
    </span>
  ) : (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border border-dashed border-amber-400/80 bg-amber-50/70 px-3.5 py-3 text-[12.5px] text-amber-800 dark:border-amber-500/50 dark:bg-amber-950/30 dark:text-amber-200",
        className,
      )}
    >
      <Construction className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-semibold">{label}: BE chưa có</p>
        {detail && <p className="mt-0.5 opacity-90 leading-relaxed">{detail}</p>}
      </div>
    </div>
  );

/**
 * Nhãn "Ảnh minh họa" trên ảnh tin BE. Đặt trong cùng khung (relative) với <img>:
 * `show` = tin chưa có ảnh; ảnh thật tải lỗi thì `imgFallback` tự bỏ `hidden`.
 */
export const IllustrativeBadge = ({ show, className }: { show?: boolean; className?: string }) => (
  <span
    data-illustrative-badge
    hidden={!show}
    title="BE chưa có ảnh cho tin này (hoặc ảnh không tải được) — đang hiện ảnh mẫu cùng loại BĐS"
    className={cn(
      "absolute bottom-2.5 left-2.5 z-10 rounded-md bg-black/60 px-2 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-sm",
      className,
    )}
  >
    Ảnh minh họa
  </span>
);
