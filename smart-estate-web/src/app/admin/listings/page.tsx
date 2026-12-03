import type { Metadata } from "next";
import { AdminListingsPage } from "@/features/admin/pages/AdminListingsPage";

export const metadata: Metadata = { title: "Duyệt tin đăng" };

export default function Page() {
  return <AdminListingsPage />;
}
