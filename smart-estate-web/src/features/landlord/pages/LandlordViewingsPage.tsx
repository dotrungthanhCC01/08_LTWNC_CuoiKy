"use client";

import { RefreshButton } from "@/components/common/RefreshButton";
import { ViewingsList } from "@/features/rental/components/ViewingsList";

/** Chủ trọ: yêu cầu xem nhà người thuê gửi tới (GET /viewings/mine) — chỉ có thể từ chối */
export const LandlordViewingsPage = () => (
  <div className="space-y-5">
    <div className="relative pr-28">
      <RefreshButton keys={[["rental", "viewings"]]} className="absolute right-0 top-0" />
      <h1 className="text-[28px] font-medium tracking-tight leading-none">Lịch xem nhà</h1>
      <p className="mt-2 text-[13px] text-muted-foreground">
        Người thuê gửi yêu cầu xem nhà cho tin của bạn. Thời gian xem hai bên thống nhất qua tin nhắn; bạn có thể từ chối
        yêu cầu không phù hợp.
      </p>
    </div>
    <div className="rounded-[24px] bg-card p-5">
      <ViewingsList role="landlord" />
    </div>
  </div>
);
