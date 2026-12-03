import type { Metadata } from "next";
import { LandlordListingsPage } from "@/features/landlord/pages/LandlordListingsPage";

export const metadata: Metadata = { title: "Tin đăng của tôi" };

export default function Page() {
  return <LandlordListingsPage />;
}
