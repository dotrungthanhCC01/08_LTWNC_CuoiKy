import type { Metadata } from "next";
import { LandlordOverviewPage } from "@/features/landlord/pages/LandlordOverviewPage";

export const metadata: Metadata = { title: "Tổng quan chủ nhà" };

export default function Page() {
  return <LandlordOverviewPage />;
}
