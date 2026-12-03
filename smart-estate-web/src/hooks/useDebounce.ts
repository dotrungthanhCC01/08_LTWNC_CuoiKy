import { useEffect, useState } from "react";

/**
 * Custom hook generic: trả về `value` chỉ sau khi nó ngừng thay đổi `delay` ms.
 * Dùng cho ô tìm kiếm để không lọc / gọi API lại ở mỗi phím gõ.
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
