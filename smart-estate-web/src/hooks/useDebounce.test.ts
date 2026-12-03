import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDebounce } from "@/hooks/useDebounce";

describe("useDebounce<T>", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("chỉ cập nhật sau khi giá trị ngừng thay đổi đủ thời gian chờ", () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 300), { initialProps: { v: "a" } });
    rerender({ v: "ab" });
    rerender({ v: "abc" });
    act(() => vi.advanceTimersByTime(299));
    expect(result.current).toBe("a");
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe("abc");
  });

  it("giữ đúng kiểu với giá trị không phải chuỗi", () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 100), { initialProps: { v: { page: 1 } } });
    rerender({ v: { page: 2 } });
    act(() => vi.advanceTimersByTime(100));
    expect(result.current).toEqual({ page: 2 });
  });
});
