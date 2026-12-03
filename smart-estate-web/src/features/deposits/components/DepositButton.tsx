"use client";

import { useState } from "react";
import { ShieldCheck, Ban, CreditCard, CheckCircle2, Home } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMyDeposits } from "@/features/rental/api/rental.api";
import { rememberCheckout } from "@/features/deposits/lib/pendingCheckout";
import type { CreatedDeposit } from "@/features/deposits/api/deposits.api";
import type { Property } from "@/features/properties/model";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useRequireAuth } from "@/features/auth/context/AuthPromptContext";
import { DepositDialog } from "@/features/deposits/components/DepositDialog";
import { canDeposit, formatVndShort, getDepositAmountVnd, isAvailable } from "@/features/deposits/utils";
import { cn } from "@/lib/utils";

interface DepositButtonProps {
  property: Property;
  /** card: nút gọn trên thẻ BĐS; detail: nút lớn ở trang chi tiết */
  variant?: "card" | "detail";
  className?: string;
}

/**
 * Nút "Đặt cọc" — chỉ hiện với tin cho thuê.
 * Khách → modal mời đăng nhập; chủ trọ/admin → khóa (chỉ người thuê đặt cọc); tin hết trống → khóa.
 */
export const DepositButton = ({ property, variant = "card", className }: DepositButtonProps) => {
  const { user } = useAuth();
  const { requireAuth } = useRequireAuth();
  const [open, setOpen] = useState(false);
  // Đơn đang giữ chỗ của chính tôi trên tin này → cho thanh toán tiếp thay vì báo "Đã có người thuê"
  const mine = useMyDeposits(user?.role === "user");
  const myHold = mine.data?.find((d) => d.listingId === property.id && d.status === "PENDING_PAYMENT" && d.checkoutUrl);
  // Giữ đơn đang thanh toán tiếp trong lúc hộp mở: trả tiền xong đơn hết "giữ chỗ" nhưng hộp vẫn hiện bước thành công
  const [resumed, setResumed] = useState<CreatedDeposit | null>(null);
  const router = useRouter();
  // Đơn của chính tôi trên tin này đã thanh toán / đang thuê → hiện trạng thái của tôi thay vì "Đã có người thuê".
  // Đã trả phòng (movedOutAt) thì không còn là đơn của tôi trên tin này: tin về Khả dụng, đặt cọc lại được như người khác
  const myDeal = mine.data?.find(
    (d) =>
      d.listingId === property.id &&
      !d.movedOutAt &&
      (d.status === "PAID" || d.status === "REFUND_REQUESTED" || d.status === "RELEASED" || d.status === "WITHDRAWN"),
  );

  if (!canDeposit(property)) return null;

  if (myDeal && !myHold && !open) {
    const renting = myDeal.status === "RELEASED" || myDeal.status === "WITHDRAWN";
    const label = renting
      ? "Bạn đang thuê nhà này"
      : myDeal.status === "REFUND_REQUESTED"
        ? "Bạn đã yêu cầu hoàn cọc · Chờ xử lý"
        : "Bạn đã đặt cọc · Chờ nhận phòng";
    return (
      <button
        type="button"
        onClick={(e) => {
          // Nút nằm trong Link của card: không mở trang chi tiết
          e.preventDefault();
          e.stopPropagation();
          router.push(renting ? "/my-properties" : "/payment");
        }}
        title={renting ? "Xem ở Quản lý Bất động sản" : "Xem đơn đặt cọc ở trang Thanh toán"}
        className={cn(
          "w-full flex items-center justify-center gap-2 font-bold transition-all cursor-pointer",
          "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
          variant === "detail" ? "h-13 rounded-2xl text-[14.5px] shadow-md" : "h-10 rounded-xl text-[13px]",
          className,
        )}
      >
        {renting ? <Home className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
        {label}
      </button>
    );
  }

  if (myHold || (open && resumed))
    return (
      <>
        <button
          type="button"
          onClick={(e) => {
            // Nút nằm trong Link của card: không mở trang chi tiết
            e.preventDefault();
            e.stopPropagation();
            if (!myHold) return;
            rememberCheckout(myHold.id);
            setResumed({
              depositId: myHold.id,
              status: "PENDING_PAYMENT",
              listingId: myHold.listingId,
              amountVnd: myHold.amountVnd,
              expiresAt: myHold.expiresAt ?? new Date(Date.parse(myHold.createdAt) + 10 * 60_000).toISOString(),
              holdRemainingSeconds: 600,
              checkoutUrl: myHold.checkoutUrl!,
              qrCode: myHold.qrCode ?? "",
            });
            setOpen(true);
          }}
          className={cn(
            "w-full flex items-center justify-center gap-2 font-bold transition-all cursor-pointer",
            "bg-amber-500 text-white hover:bg-amber-600 shadow-sm",
            variant === "detail" ? "h-13 rounded-2xl text-[14.5px] shadow-md" : "h-10 rounded-xl text-[13px]",
            className,
          )}
        >
          <CreditCard className="w-4 h-4" /> Bạn đang giữ chỗ · Tiếp tục thanh toán
        </button>
        <DepositDialog
          property={property}
          open={open}
          onOpenChange={setOpen}
          resume={resumed ?? undefined}
        />
      </>
    );

  const amount = getDepositAmountVnd(property);
  const available = isAvailable(property);
  const wrongRole = !!user && user.role !== "user";
  const disabled = !available || wrongRole;

  const label = !available
    ? "Đã có người thuê"
    : variant === "detail"
      ? `Đặt cọc giữ chỗ · ${formatVndShort(amount)}`
      : `Đặt cọc · ${formatVndShort(amount)}`;

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        title={wrongRole ? "Chỉ tài khoản người thuê mới đặt cọc được" : undefined}
        onClick={(e) => {
          // Nút nằm trong Link của card: không cho mở trang chi tiết
          e.preventDefault();
          e.stopPropagation();
          requireAuth(() => setOpen(true), { reason: "deposit" });
        }}
        className={cn(
          "w-full flex items-center justify-center gap-2 font-bold transition-all cursor-pointer",
          "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 hover:-translate-y-px shadow-sm",
          "disabled:bg-zinc-100 disabled:text-zinc-400 disabled:shadow-none disabled:cursor-not-allowed disabled:hover:translate-y-0 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500",
          variant === "detail" ? "h-13 rounded-2xl text-[14.5px] shadow-md" : "h-10 rounded-xl text-[13px]",
          className,
        )}
      >
        {available ? <ShieldCheck className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
        {label}
      </button>

      {/* Giữ hộp đặt cọc khi đang mở: tạo đơn xong tin chuyển sang "đã giữ chỗ" (tải lại ngay),
          nếu gỡ hộp theo `available` thì người đặt mất bước thanh toán */}
      {(available || open) && <DepositDialog property={property} open={open} onOpenChange={setOpen} />}
    </>
  );
};
