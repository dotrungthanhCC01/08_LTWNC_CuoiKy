import type { Metadata } from "next";
import { LandlordDepositsPage } from "@/features/landlord/pages/LandlordDepositsPage";

export const metadata: Metadata = { title: "Đặt cọc" };

export default function Page() {
  return <LandlordDepositsPage />;
}
