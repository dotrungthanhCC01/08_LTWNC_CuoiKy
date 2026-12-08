import type { Metadata } from "next";
import { AppHomePage } from "@/views/AppHomePage";

/**
 * Trang chủ trong ứng dụng. noindex: kết quả Google của tên miền phải dẫn về `/` (trang giới thiệu),
 * không phải `/home`. follow vẫn bật để bot đi tiếp tới các tin đăng được liên kết từ đây.
 */
export const metadata: Metadata = {
  title: "Trang chủ",
  robots: { index: false, follow: true },
};

export default function Page() {
  return <AppHomePage />;
}
