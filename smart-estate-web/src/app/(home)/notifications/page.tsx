import type { Metadata } from "next";
import { NotificationsPage } from "@/features/notifications/pages/NotificationsPage";

export const metadata: Metadata = { title: "Thông báo", robots: { index: false, follow: false } };

export default function Page() {
  return <NotificationsPage />;
}
