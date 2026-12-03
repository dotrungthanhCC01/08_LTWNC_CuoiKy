import type { Metadata } from "next";
import { PaymentPage } from "@/features/dashboard/pages/PaymentPage";

export const metadata: Metadata = { title: "Thanh toán", robots: { index: false, follow: false } };

export default function Page() {
  return <PaymentPage />;
}
