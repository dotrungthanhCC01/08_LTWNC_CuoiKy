import { cn } from "@/lib/utils";

/**
 * Logo Smart Estate (huy hiệu "SMARTESTATE · SINCE 2026"): ảnh `public/brand/logo.png`, nền ngoài trong suốt,
 * lòng huy hiệu nền trắng nên đặt được cả trên nền sáng lẫn nền tối. Favicon cùng hình: `src/app/icon.png`.
 */
export const BrandMark = ({ className }: { className?: string }) => (
  <img src="/brand/logo.png" alt="Smart Estate" draggable={false} className={cn("h-10 w-auto shrink-0 select-none object-contain", className)} />
);
