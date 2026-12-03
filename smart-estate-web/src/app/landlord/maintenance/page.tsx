import type { Metadata } from "next";
import { LandlordTicketsPage } from "@/features/tickets/pages/LandlordTicketsPage";

export const metadata: Metadata = { title: "Yêu cầu bảo trì" };

export default function Page() {
  return <LandlordTicketsPage />;
}
