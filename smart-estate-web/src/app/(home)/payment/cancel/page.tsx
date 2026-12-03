import type { Metadata } from "next";
import { PaymentResultPage } from "@/features/deposits/pages/PaymentResultPage";

export const metadata: Metadata = { title: "Đã hủy thanh toán", robots: { index: false, follow: false } };

export default function Page() {
  return <PaymentResultPage variant="cancel" />;
}
