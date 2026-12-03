import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 1000 * 60 * 5, // Cache 5 phút
    },
  },
});

/**
 * Ảnh tin đăng là link S3 có chữ ký, BE cho sống 15 phút (`X-Amz-Expires=900`). Trang mở lâu hoặc quay lại trang
 * cũ thì cache React Query vẫn giữ link hết hạn → ảnh lỗi 403 (DevTools báo "(failed)") cho tới khi F5.
 * Bắt lỗi tải ảnh có chữ ký ở mức document rồi làm mới các query: BE ký lại link mới. Chặn 30 giây/lần để
 * một trang nhiều ảnh lỗi cùng lúc chỉ làm mới một lần (gateway giới hạn số yêu cầu mỗi phút).
 */
export const watchExpiredSignedImages = () => {
  let lastRefresh = 0;
  const onError = (e: Event) => {
    const el = e.target;
    if (!(el instanceof HTMLImageElement) || !el.src.includes("X-Amz-Signature=")) return;
    if (Date.now() - lastRefresh < 30_000) return;
    lastRefresh = Date.now();
    void queryClient.invalidateQueries();
  };
  // Sự kiện error của <img> không nổi bọt: phải nghe ở pha capture
  document.addEventListener("error", onError, true);
  return () => document.removeEventListener("error", onError, true);
};
