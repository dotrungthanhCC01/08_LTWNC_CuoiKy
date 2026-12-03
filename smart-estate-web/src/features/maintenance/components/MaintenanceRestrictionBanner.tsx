"use client";

import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useMaintenanceRestriction, useMyMaintenance } from "@/features/maintenance/api/maintenance.api";
import { cn } from "@/lib/utils";

/** Chủ trọ đang bị cảnh cáo bảo trì? (BE vẫn chặn; FE dùng để hiện cảnh báo và khóa nút) */
export const useLandlordRestricted = () => {
  const { user } = useAuth();
  const q = useMaintenanceRestriction(user?.role === "landlord");
  return { blocked: !!q.data?.blocked, requestIds: q.data?.requestIds ?? [] };
};

export const RESTRICTED_HINT =
  "Bạn đang bị cảnh cáo vì chưa sửa xong yêu cầu sửa chữa. Mở lại khi người thuê xác nhận “Đã được sửa”.";

/**
 * Banner đỏ cho chủ trọ bị cảnh cáo: khóa đăng tin mới và rút tiền cho tới khi người thuê xác nhận đã sửa xong
 * đúng (các) yêu cầu bị cảnh cáo. Việc sửa do chủ trọ và người thuê tự xử lý với nhau, banner chỉ báo tình trạng.
 */
export const MaintenanceRestrictionBanner = ({ className }: { className?: string }) => {
  const { blocked, requestIds } = useLandlordRestricted();
  const mine = useMyMaintenance(undefined, blocked);
  if (!blocked) return null;
  const titles = (mine.data ?? []).filter((r) => requestIds.includes(r.id)).map((r) => r.listingTitle);
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200",
        className,
      )}
    >
      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
      <p className="min-w-0 flex-1">
        <b>Bạn đang bị cảnh cáo</b> vì chưa sửa xong yêu cầu sửa chữa
        {titles.length > 0 && (
          <>
            {" "}
            ở <b>{titles.join(", ")}</b>
          </>
        )}
        . Tạm khóa <b>đăng tin mới</b> và <b>rút tiền</b> cho tới khi người thuê xác nhận <b>“Đã được sửa”</b>.
      </p>
    </div>
  );
};
