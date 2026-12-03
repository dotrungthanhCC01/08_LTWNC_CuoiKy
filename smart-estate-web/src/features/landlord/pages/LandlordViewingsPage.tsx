"use client";

import { RefreshButton } from "@/components/common/RefreshButton";
import { ViewingsList } from "@/features/rental/components/ViewingsList";

/** Chủ trọ: yêu cầu xem nhà người thuê gửi tới (GET /viewings/mine) — xác nhận, từ chối kèm lý do, xác nhận hủy */
export const LandlordViewingsPage = () => (
  <div className="space-y-5">
    <div className="relative pr-28">
      <RefreshButton keys={[["rental", "viewings"]]} className="absolute right-0 top-0" />
      <h1 className="text-[28px] font-medium tracking-tight leading-none">Lịch xem nhà</h1>
      <p className="mt-2 text-[13px] text-muted-foreground">
        Xác nhận lịch hẹn xem nhà, từ chối kèm lý do hoặc xác nhận yêu cầu hủy lịch từ người thuê.
      </p>
    </div>
    <div className="rounded-[24px] bg-card p-5">
      <ViewingsList role="landlord" />
    </div>
  </div>
);
