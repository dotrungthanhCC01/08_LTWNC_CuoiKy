import type { Metadata } from "next";
import { AdminMaintenancePage } from "@/features/admin/pages/AdminMaintenancePage";

export const metadata: Metadata = { title: "Yêu cầu bảo trì" };

export default function Page() {
  return <AdminMaintenancePage />;
}
