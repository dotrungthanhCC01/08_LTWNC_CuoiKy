import type { Metadata } from "next";
import { HomePage } from "@/views/HomePage";

/**
 * `/` là trang đại diện của tên miền trên Google: canonical trỏ về chính nó.
 * (`/home` là trang chủ trong ứng dụng, đặt noindex để Google không chọn nó thay cho `/`.)
 */
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Page() {
  return <HomePage />;
}
