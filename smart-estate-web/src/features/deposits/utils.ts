import type { Property } from "@/features/properties/model";

/** BE chỉ đặt cọc cho tin cho thuê còn trống (BR-05) */
export const canDeposit = (p: Property) => p.listingType === "rent";
export const isAvailable = (p: Property) => p.status === "active";

/** Tiền cọc (VND) do BE tính cho tin (10% giá thuê, BR-04); tin bán / chưa có thì 0 */
export const getDepositAmountVnd = (p: Property) => p.depositAmountVnd ?? 0;

export const formatVnd = (n: number) => `${n.toLocaleString("vi-VN")} ₫`;

/** "4,2 triệu" cho nút gọn trên card */
export const formatVndShort = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} triệu`
    : `${Math.round(n / 1000).toLocaleString("vi-VN")}k`;
