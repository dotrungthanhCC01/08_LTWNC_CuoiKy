import { afterEach, describe, expect, it, vi } from "vitest";
import { ago, metaOf } from "@/features/notifications/lib/notificationMeta";
import { changePct } from "@/features/landlord/lib/listingAnalytics";

describe("thông báo & thống kê", () => {
  afterEach(() => vi.useRealTimers());

  it("thời gian tương đối: vừa xong / phút / giờ", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00Z"));
    expect(ago("2026-12-01T11:59:40Z")).toBe("vừa xong");
    expect(ago("2026-12-01T11:15:00Z")).toBe("45 phút trước");
    expect(ago("2026-12-01T09:00:00Z")).toBe("3 giờ trước");
  });

  it("loại thông báo lạ dùng icon và màu mặc định", () => {
    expect(metaOf("DEPOSIT_PAID").tone).toBe("success");
    expect(metaOf("KHONG_CO").tone).toBe("neutral");
  });

  it("% thay đổi so với kỳ trước; kỳ trước bằng 0 thì không tính", () => {
    expect(changePct({ current: 15, previous: 10 })).toBe(50);
    expect(changePct({ current: 5, previous: 10 })).toBe(-50);
    expect(changePct({ current: 3, previous: 0 })).toBeNull();
  });
});
