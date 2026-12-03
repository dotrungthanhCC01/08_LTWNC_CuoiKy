import { cn } from "@/lib/utils";

/**
 * Số "việc cần xử lý" trên menu (sidebar admin, header chủ trọ) — cùng một kiểu cho mọi role.
 * Rê chuột hiện tooltip chung, vd. "3 tin chờ duyệt". Không render khi count = 0.
 */
export const NavBadge = ({
  count,
  hint,
  active,
  side = "top",
  className,
}: {
  count?: number;
  /** Phần sau con số trong tooltip, vd. "tin chờ duyệt" */
  hint?: string;
  /** Mục menu đang được chọn (nền tối) → số đổi sang nền trong suốt cho dễ đọc */
  active?: boolean;
  side?: "top" | "bottom" | "right" | "left";
  className?: string;
}) => {
  if (!count || count <= 0) return null;
  return (
    <span
      title={hint ? `${count} ${hint}` : undefined}
      data-tooltip-side={side}
      className={cn(
        "inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums leading-none",
        active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-[#C9A253] text-[#121212]",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
};
