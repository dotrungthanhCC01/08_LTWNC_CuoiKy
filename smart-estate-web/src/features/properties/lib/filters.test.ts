import { describe, expect, it } from "vitest";
import {
  countActiveFilters,
  EMPTY_FILTERS,
  filtersFromSearchParams,
  filtersToSearchParams,
  toBeParams,
} from "@/features/properties/lib/filters";

describe("bộ lọc BĐS ↔ URL ↔ tham số BE", () => {
  it("thuê: khoảng giá tính theo triệu, 999 = không giới hạn trên", () => {
    const params = toBeParams({ ...EMPTY_FILTERS, listingType: "rent", priceRange: "3-999", available: true }, "price-asc");
    expect(params).toEqual({ listingType: "RENT", minPrice: 3_000_000, available: true, sort: "price_asc" });
  });

  it("bán: khoảng giá tính theo tỷ; sắp theo diện tích thì BE lấy mới nhất", () => {
    const params = toBeParams({ ...EMPTY_FILTERS, listingType: "buy", priceRange: "2-5", minArea: "40" }, "area");
    expect(params).toMatchObject({ listingType: "SALE", minPrice: 2e9, maxPrice: 5e9, minArea: 40, sort: "newest" });
  });

  it("đọc lại đúng bộ lọc từ URL, bỏ tiện ích lạ và loại nhu cầu sai", () => {
    const f = filtersFromSearchParams(new URLSearchParams("q=gần trường&type=hack&amenities=WIFI,XYZ&available=1"));
    expect(f.keyword).toBe("gần trường");
    expect(f.listingType).toBe("");
    expect(f.amenities).toEqual(["WIFI"]);
    expect(f.available).toBe(true);
  });

  it("ghi ra URL rồi đọc lại được đúng bộ lọc ban đầu", () => {
    const original = { ...EMPTY_FILTERS, keyword: "căn hộ", cityId: "c1", listingType: "rent" as const, minBedrooms: "2" };
    const roundTrip = filtersFromSearchParams(filtersToSearchParams(original));
    expect(roundTrip).toEqual(original);
    expect(countActiveFilters(original)).toBe(3);
  });
});
