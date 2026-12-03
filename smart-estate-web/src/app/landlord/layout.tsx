import type { Metadata } from "next";
import type { ReactNode } from "react";
import { withRole } from "@/components/common/withRole";
import { LandlordLayout } from "@/layouts/LandlordLayout";

// Khu riêng (sau đăng nhập / trang đăng nhập): không cho công cụ tìm kiếm lập chỉ mục
export const metadata: Metadata = { robots: { index: false, follow: false } };

// Lớp bảo vệ 2 (sau proxy.ts): chỉ vai trò landlord mới thấy khung chủ nhà
const GuardedLandlordLayout = withRole(LandlordLayout, "landlord");

export default function Layout({ children }: { children: ReactNode }) {
  return <GuardedLandlordLayout>{children}</GuardedLandlordLayout>;
}
