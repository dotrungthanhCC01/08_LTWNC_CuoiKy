import type { Metadata } from "next";
import type { ReactNode } from "react";
import { withRole } from "@/components/common/withRole";
import { AdminLayout } from "@/layouts/AdminLayout";

// Khu riêng (sau đăng nhập / trang đăng nhập): không cho công cụ tìm kiếm lập chỉ mục
export const metadata: Metadata = { robots: { index: false, follow: false } };

// Lớp bảo vệ 2 (sau proxy.ts): chỉ vai trò admin mới thấy khung quản trị
const GuardedAdminLayout = withRole(AdminLayout, "admin");

export default function Layout({ children }: { children: ReactNode }) {
  return <GuardedAdminLayout>{children}</GuardedAdminLayout>;
}
