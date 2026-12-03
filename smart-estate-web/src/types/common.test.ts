import { describe, expect, it } from "vitest";
import { isDefined, isOneOf } from "@/types/common";

describe("type guard dùng chung", () => {
  it("isDefined bỏ null / undefined nhưng giữ 0 và chuỗi rỗng", () => {
    const values: (number | string | null | undefined)[] = [0, null, "", undefined, 5];
    const kept: (number | string)[] = values.filter(isDefined);
    expect(kept).toEqual([0, "", 5]);
  });

  it("isOneOf kiểm tra giá trị nằm trong tập cho trước", () => {
    const sorts = ["newest", "price-asc"] as const;
    expect(isOneOf(sorts, "newest")).toBe(true);
    expect(isOneOf(sorts, "oldest")).toBe(false);
    expect(isOneOf(sorts, 1)).toBe(false);
  });
});
