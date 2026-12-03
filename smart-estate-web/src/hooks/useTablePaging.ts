import { useState } from "react";

export interface TablePaging<T> {
  pageSize: number;
  setPageSize: (n: number) => void;
  page: number;
  setPage: (n: number) => void;
  totalPages: number;
  /** Các dòng của trang hiện tại */
  pageItems: T[];
  /** Số thứ tự dòng đầu / cuối đang hiển thị (đếm từ 1), 0 khi danh sách rỗng */
  from: number;
  to: number;
}

/**
 * Custom hook generic: phân trang phía client cho mọi loại bảng (đơn cọc, giao dịch, hoàn / rút, bảo trì, thông báo…).
 * `resetKey` đổi (bộ lọc, từ khoá, cách sắp xếp) thì quay về trang 1.
 */
export function useTablePaging<T>(items: T[], resetKey: string, initialPageSize = 7): TablePaging<T> {
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [page, setPage] = useState(1);
  const [prevKey, setPrevKey] = useState(resetKey);
  if (prevKey !== resetKey) {
    setPrevKey(resetKey);
    setPage(1);
  }
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, totalPages);
  return {
    pageSize,
    setPageSize: (n: number) => {
      setPageSize(n);
      setPage(1);
    },
    page: current,
    setPage,
    totalPages,
    pageItems: items.slice((current - 1) * pageSize, current * pageSize),
    from: items.length ? (current - 1) * pageSize + 1 : 0,
    to: Math.min(current * pageSize, items.length),
  };
}
