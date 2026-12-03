import type { Metadata } from "next";
import { AdminDepositsPage } from "@/features/admin/pages/AdminDepositsPage";

export const metadata: Metadata = { title: "Đặt cọc & giao dịch" };

export default function Page() {
  return <AdminDepositsPage />;
}
