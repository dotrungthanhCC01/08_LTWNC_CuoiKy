import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useTablePaging } from "@/hooks/useTablePaging";

const rows = Array.from({ length: 23 }, (_, i) => ({ id: i + 1 }));

describe("useTablePaging<T>", () => {
  it("cắt đúng dòng của trang đầu và tính tổng số trang", () => {
    const { result } = renderHook(() => useTablePaging(rows, "k", 10));
    expect(result.current.totalPages).toBe(3);
    expect(result.current.pageItems.map((r) => r.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect([result.current.from, result.current.to]).toEqual([1, 10]);
  });

  it("trang cuối chỉ có phần còn lại", () => {
    const { result } = renderHook(() => useTablePaging(rows, "k", 10));
    act(() => result.current.setPage(3));
    expect(result.current.pageItems.map((r) => r.id)).toEqual([21, 22, 23]);
    expect([result.current.from, result.current.to]).toEqual([21, 23]);
  });

  it("đổi bộ lọc (resetKey) thì quay về trang 1", () => {
    const { result, rerender } = renderHook(({ key }) => useTablePaging(rows, key, 10), { initialProps: { key: "a" } });
    act(() => result.current.setPage(2));
    expect(result.current.page).toBe(2);
    rerender({ key: "b" });
    expect(result.current.page).toBe(1);
  });

  it("đổi số dòng / trang thì về trang 1; danh sách rỗng vẫn có 1 trang", () => {
    const { result } = renderHook(() => useTablePaging(rows, "k", 5));
    act(() => result.current.setPage(4));
    act(() => result.current.setPageSize(20));
    expect(result.current.page).toBe(1);
    expect(result.current.totalPages).toBe(2);

    const empty = renderHook(() => useTablePaging<{ id: number }>([], "k"));
    expect(empty.result.current.totalPages).toBe(1);
    expect([empty.result.current.from, empty.result.current.to]).toEqual([0, 0]);
  });
});
