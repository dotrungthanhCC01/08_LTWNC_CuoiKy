import type { Metadata } from "next";
import { LandlordRoomsPage } from "@/features/landlord/pages/LandlordRoomsPage";

export const metadata: Metadata = { title: "Phòng & thống kê" };

export default function Page() {
  return <LandlordRoomsPage />;
}
