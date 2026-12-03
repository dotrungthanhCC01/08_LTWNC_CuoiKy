import { beforeEach, describe, expect, it } from "vitest";
import { MAX_COMPARE, useCompareStore } from "@/features/properties/store/compare.store";

const { toggle, remove, clear } = useCompareStore.getState();

describe("compare store (Zustand)", () => {
  beforeEach(() => clear());

  it("toggle thêm rồi bỏ chọn cùng một BĐS", () => {
    toggle("a");
    expect(useCompareStore.getState().ids).toEqual(["a"]);
    toggle("a");
    expect(useCompareStore.getState().ids).toEqual([]);
  });

  it(`không cho chọn quá ${MAX_COMPARE} BĐS`, () => {
    ["a", "b", "c", "d"].forEach(toggle);
    expect(useCompareStore.getState().ids).toEqual(["a", "b", "c"]);
  });

  it("remove bỏ đúng một BĐS, bỏ qua id không có; clear xoá hết", () => {
    ["a", "b"].forEach(toggle);
    remove("x");
    expect(useCompareStore.getState().ids).toEqual(["a", "b"]);
    remove("a");
    expect(useCompareStore.getState().ids).toEqual(["b"]);
    clear();
    expect(useCompareStore.getState().ids).toEqual([]);
  });
});
