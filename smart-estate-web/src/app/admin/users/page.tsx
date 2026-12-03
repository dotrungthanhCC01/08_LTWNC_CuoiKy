import type { Metadata } from "next";
import { AdminUsersPage } from "@/features/admin/pages/AdminUsersPage";

export const metadata: Metadata = { title: "Người dùng" };

export default function Page() {
  return <AdminUsersPage />;
}
