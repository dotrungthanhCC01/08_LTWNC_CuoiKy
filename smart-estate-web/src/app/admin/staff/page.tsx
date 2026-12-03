import type { Metadata } from "next";
import { AdminStaffPage } from "@/features/admin/pages/AdminStaffPage";

export const metadata: Metadata = { title: "Nhân viên quản trị" };

export default function Page() {
  return <AdminStaffPage />;
}
