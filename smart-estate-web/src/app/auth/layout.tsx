import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthLayout } from "@/layouts/AuthLayout";

// Khu riêng (sau đăng nhập / trang đăng nhập): không cho công cụ tìm kiếm lập chỉ mục
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Layout({ children }: { children: ReactNode }) {
  return <AuthLayout>{children}</AuthLayout>;
}
