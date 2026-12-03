import type { Metadata } from "next";
import { LandlordOverviewPage } from "@/features/landlord/pages/LandlordOverviewPage";

export const metadata: Metadata = { title: "Doanh thu & thanh toán" };

export default function Page() {
  return <LandlordOverviewPage />;
}
