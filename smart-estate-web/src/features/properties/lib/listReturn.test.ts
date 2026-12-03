import { describe, expect, it } from "vitest";
import { listLabel, rememberListUrl, useListReturnStore } from "@/features/properties/lib/listReturn";

describe("listReturn (Zustand persist sessionStorage)", () => {
  it("ghi nhớ URL danh sách vừa xem", () => {
    rememberListUrl("/properties?type=buy&page=2");
    expect(useListReturnStore.getState().url).toBe("/properties?type=buy&page=2");
    expect(sessionStorage.getItem("se:lastPropertyList")).toContain("page=2");
  });

  it("nhãn breadcrumb theo loại nhu cầu trong URL", () => {
    expect(listLabel("/properties?type=buy")).toBe("Mua BĐS");
    expect(listLabel("/properties?type=rent&page=3")).toBe("Thuê BĐS");
    expect(listLabel(null)).toBe("Bất động sản");
  });
});
