import type { Metadata } from "next";
import { LandlordViewingsPage } from "@/features/landlord/pages/LandlordViewingsPage";

export const metadata: Metadata = { title: "Lịch xem nhà" };

export default function Page() {
  return <LandlordViewingsPage />;
}
