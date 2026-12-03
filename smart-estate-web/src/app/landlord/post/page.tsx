import type { Metadata } from "next";
import { LandlordPostPage } from "@/features/landlord/pages/LandlordPostPage";

export const metadata: Metadata = { title: "Đăng tin" };

export default function Page() {
  return <LandlordPostPage />;
}
