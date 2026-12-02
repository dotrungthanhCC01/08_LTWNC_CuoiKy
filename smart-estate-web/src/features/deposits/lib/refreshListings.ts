"use client";

import { useEffect, useRef } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { RentalDeposit } from "@/features/rental/api/rental.api";

/**
 * Đặt cọc đổi trạng thái tin (AVAILABLE → HELD → DEPOSITED / quay lại AVAILABLE khi hết hạn).
 * Thẻ BĐS, trang chi tiết, khu chủ trọ đọc tin từ cache ["properties"] / ["listings"] → phải làm mới.
 */
const invalidate = (qc: QueryClient) => {
  qc.invalidateQueries({ queryKey: ["properties"] });
  qc.invalidateQueries({ queryKey: ["listings"] });
};

/**
 * Hộp đặt cọc đang mở thì HOÃN làm mới: danh sách tin công khai chỉ trả tin còn trống, tin vừa giữ chỗ sẽ biến
 * khỏi danh sách → thẻ (và hộp đặt cọc nằm trong thẻ) bị gỡ, người đặt mất bước thanh toán. Đóng hộp mới làm mới.
 */
let openDialogs = 0;
let deferred = false;

export const refreshListings = (qc: QueryClient) => {
  if (openDialogs > 0) {
    deferred = true;
    return;
  }
  invalidate(qc);
};

/** Gọi khi hộp đặt cọc mở; hàm trả về gọi khi đóng (làm mới phần đã hoãn) */
export const holdListingRefresh = (qc: QueryClient) => {
  openDialogs++;
  return () => {
    openDialogs = Math.max(0, openDialogs - 1);
    if (openDialogs === 0 && deferred) {
      deferred = false;
      invalidate(qc);
    }
  };
};

/**
 * Theo dõi đơn đặt cọc của tôi (đang được tải lại định kỳ): trạng thái đơn nào đổi
 * — kể cả khi thanh toán ở tab payOS khác — thì làm mới tin đăng ngay, không cần F5.
 */
export const useRefreshListingsOnDepositChange = (deposits: RentalDeposit[] | undefined) => {
  const qc = useQueryClient();
  const sig = deposits?.map((d) => `${d.id}:${d.status}`).join("|");
  const prev = useRef(sig);
  useEffect(() => {
    if (sig === undefined) return;
    if (prev.current !== undefined && prev.current !== sig) refreshListings(qc);
    prev.current = sig;
  }, [sig, qc]);
};
