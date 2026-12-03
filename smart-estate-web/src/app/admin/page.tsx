import type { Metadata } from "next";
import { AdminDashboardPage } from "@/features/admin/pages/AdminDashboardPage";

export const metadata: Metadata = { title: "Tổng quan quản trị" };

export default function Page() {
  return <AdminDashboardPage />;
}
