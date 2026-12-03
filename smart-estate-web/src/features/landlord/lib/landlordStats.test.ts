import { describe, expect, it } from "vitest";
import { computeLandlordStats, formatShortVnd, isTaken, normalizeProvince } from "@/features/landlord/lib/landlordStats";
import { makeManaged } from "@/test/factories";

describe("thống kê dashboard chủ trọ", () => {
  it("đếm theo trạng thái / duyệt và cộng đúng tiền cọc, tiền thuê", () => {
    const s = computeLandlordStats([
      makeManaged({ id: "1", beStatus: "AVAILABLE", approvalStatus: "APPROVED", priceVnd: 3_000_000 }),
      makeManaged({ id: "2", beStatus: "HELD", depositAmountVnd: 200_000 }),
      makeManaged({ id: "3", beStatus: "RENTED", priceVnd: 5_000_000, depositAmountVnd: 500_000, district: "Cầu Giấy" }),
      makeManaged({ id: "4", beStatus: "HIDDEN", approvalStatus: "REJECTED", city: "TP HCM" }),
    ]);
    expect(s.total).toBe(4);
    expect(s.taken).toBe(2);
    expect(s.byApproval).toEqual({ PENDING_REVIEW: 0, APPROVED: 3, REJECTED: 1 });
    expect(s.depositPendingVnd).toBe(200_000);
    expect(s.depositReceivedVnd).toBe(500_000);
    expect(s.monthlyRentVnd).toBe(5_000_000);
    expect(s.listedRentVnd).toBe(3_000_000 + 3_000_000 + 5_000_000);
    expect(s.byDistrict[0]).toEqual({ district: "Đống Đa", count: 3 });
    expect(s.byProvince.find((p) => p.province === "TP. Hồ Chí Minh")?.count).toBe(1);
    expect(s.weekly).toHaveLength(16);
  });

  it("chuẩn hoá tên tỉnh và trạng thái đã có người cọc", () => {
    expect(normalizeProvince(" TP. Hồ Chí Minh ")).toBe("TP. Hồ Chí Minh");
    expect(normalizeProvince("Sài Gòn")).toBe("TP. Hồ Chí Minh");
    expect(normalizeProvince("hn")).toBe("Hà Nội");
    expect(normalizeProvince("Cần Thơ")).toBe("Khác");
    expect(isTaken("DEPOSITED")).toBe(true);
    expect(isTaken("AVAILABLE")).toBe(false);
  });

  it("số tiền gọn: k / tr / tỷ", () => {
    expect(formatShortVnd(500)).toBe("500 ₫");
    expect(formatShortVnd(56_000)).toBe("56k");
    expect(formatShortVnd(1_250_000)).toBe("1,25 tr");
    expect(formatShortVnd(2_500_000_000)).toBe("2,5 tỷ");
  });
});
